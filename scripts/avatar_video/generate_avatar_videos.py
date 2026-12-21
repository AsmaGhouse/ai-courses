"""Generate talking-avatar lesson videos from one portrait image + one voice sample.

Pipeline per lesson:
  1. Voice sample (mp4/m4a/wav) -> clean 24 kHz mono reference WAV   (FFmpeg)
  2. Lesson narration script     -> speech in the cloned voice      (Coqui XTTS-v2)
  3. Portrait + speech           -> lip-synced talking-head video    (SadTalker + GFPGAN)
  4. Speech                      -> WebVTT captions                  (faster-whisper)
  5. Video + speech              -> web-optimised H.264/AAC MP4      (FFmpeg)

Outputs (in --out):
  videos/<slug>.mp4, videos/<slug>.vtt, videos/manifest.json

The <slug> is derived from the lesson title with the leading number removed, e.g.
"1.1 Your First React Component & JSX" -> "your-first-react-component-jsx".
The frontend uses the same rule (see frontend/src/features/lesson-player/lessonVideo.ts).

Designed for a GPU runtime (Google Colab T4 or better). Run setup_colab.sh first.
"""

from __future__ import annotations

import argparse
from collections.abc import Sequence
import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import UTC, datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent


def slugify(title: str) -> str:
    text = re.sub(r"^\s*\d+(\.\d+)*\s*", "", title).lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def run(cmd: Sequence[str | Path], cwd: Path | None = None) -> None:
    print("  $", " ".join(str(c) for c in cmd), flush=True)
    subprocess.run([str(c) for c in cmd], cwd=cwd, check=True)


def probe_duration(path: Path) -> float | None:
    try:
        out = subprocess.run(
            [
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", str(path),
            ],
            capture_output=True, text=True, check=True,
        ).stdout.strip()
        return round(float(out), 2)
    except Exception:  # noqa: BLE001
        return None


def prepare_voice_reference(voice_in: Path, work_dir: Path, max_seconds: int) -> Path:
    """Extract a clean mono reference clip for voice cloning."""
    ref = work_dir / "voice_reference.wav"
    run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", voice_in, "-vn",
        "-ac", "1", "-ar", "24000",
        "-af", "silenceremove=start_periods=1:start_silence=0.2:start_threshold=-45dB,loudnorm",
        "-t", str(max_seconds), ref,
    ])
    return ref


class VoiceCloner:
    def __init__(self, device: str) -> None:
        os.environ.setdefault("COQUI_TOS_AGREED", "1")
        from TTS.api import TTS  # type: ignore[import-not-found]  # Colab GPU runtime

        print("Loading XTTS-v2 voice model...", flush=True)
        self.tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(device)

    def synthesize(self, text: str, speaker_wav: Path, out_wav: Path, language: str) -> None:
        self.tts.tts_to_file(
            text=text,
            speaker_wav=str(speaker_wav),
            language=language,
            file_path=str(out_wav),
        )


class CaptionWriter:
    def __init__(self, device: str) -> None:
        from faster_whisper import WhisperModel  # type: ignore[import-not-found]  # Colab GPU runtime

        compute_type = "float16" if device == "cuda" else "int8"
        print("Loading faster-whisper caption model...", flush=True)
        self.model = WhisperModel("small.en", device=device, compute_type=compute_type)

    @staticmethod
    def _ts(seconds: float) -> str:
        ms = int(round(seconds * 1000))
        h, ms = divmod(ms, 3_600_000)
        m, ms = divmod(ms, 60_000)
        s, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"

    def write_vtt(self, audio: Path, out_vtt: Path) -> None:
        import numpy as np  # type: ignore[import-not-found]  # Colab GPU runtime

        pcm = subprocess.run(
            [
                "ffmpeg", "-v", "error", "-i", str(audio),
                "-f", "f32le", "-ac", "1", "-ar", "16000", "-",
            ],
            capture_output=True,
            check=True,
        ).stdout
        audio_np = np.frombuffer(pcm, dtype=np.float32)
        segments, _ = self.model.transcribe(audio_np, language="en", vad_filter=True)
        lines = ["WEBVTT", ""]
        for idx, seg in enumerate(segments, start=1):
            lines += [str(idx), f"{self._ts(seg.start)} --> {self._ts(seg.end)}", seg.text.strip(), ""]
        out_vtt.write_text("\n".join(lines), encoding="utf-8")


def lip_sync(
    sadtalker_dir: Path,
    image: Path,
    audio: Path,
    result_dir: Path,
    preprocess: str,
    still: bool,
    enhancer: bool,
    size: int = 512,
    expression_scale: float = 1.2,
) -> Path:
    if result_dir.exists():
        shutil.rmtree(result_dir)
    result_dir.mkdir(parents=True)
    cmd = [
        sys.executable, "inference.py",
        "--driven_audio", audio.resolve(),
        "--source_image", image.resolve(),
        "--result_dir", result_dir.resolve(),
        "--preprocess", preprocess,
        "--size", str(size),
        "--expression_scale", str(expression_scale),
    ]
    if still:
        cmd.append("--still")
    if enhancer:
        import importlib.util
        if importlib.util.find_spec("gfpgan") is not None:
            cmd += ["--enhancer", "gfpgan"]
        else:
            print("  gfpgan not installed, running SadTalker without face enhancer", flush=True)
    run(cmd, cwd=sadtalker_dir)

    videos = sorted(result_dir.rglob("*.mp4"), key=lambda p: p.stat().st_mtime)
    if not videos:
        raise RuntimeError("SadTalker finished but produced no .mp4 file")
    return videos[-1]


def finalize_video(raw_video: Path, audio: Path, out_mp4: Path) -> None:
    run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", raw_video, "-i", audio,
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", "scale='min(1280,iw)':-2",
        "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k",
        "-shortest", "-movflags", "+faststart",
        out_mp4,
    ])


def load_manifest(path: Path) -> dict:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass
    return {"videos": []}


def save_manifest(path: Path, manifest: dict) -> None:
    manifest["generated_at"] = datetime.now(UTC).isoformat()
    manifest["videos"] = sorted(manifest["videos"], key=lambda v: v["title"])
    path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--image", required=True, type=Path, help="Portrait image (jpg/png)")
    parser.add_argument("--voice", required=True, type=Path, help="Voice sample (mp4/m4a/mp3/wav)")
    parser.add_argument("--lessons", type=Path, default=HERE / "lessons.json")
    parser.add_argument("--out", type=Path, default=HERE / "output")
    parser.add_argument("--sadtalker-dir", type=Path, default=HERE / "SadTalker")
    parser.add_argument("--only", nargs="*", help="Only generate these lesson slugs")
    parser.add_argument("--force", action="store_true", help="Regenerate videos that already exist")
    parser.add_argument("--language", default="en")
    parser.add_argument("--preprocess", default="crop", choices=["full", "crop", "extfull", "resize"],
                        help="'crop' focuses on face (sharper lip-sync & faster); 'full' keeps full studio photo")
    parser.add_argument("--size", type=int, default=512, choices=[256, 512],
                        help="Face render resolution (512 gives much sharper lips than 256)")
    parser.add_argument("--expression-scale", type=float, default=1.25,
                        help="Mouth/expression intensity (1.2-1.4 gives clearer lip sync)")
    parser.add_argument("--no-still", action="store_true", help="Allow more head movement")
    parser.add_argument("--no-enhancer", action="store_true", help="Skip GFPGAN face restoration (faster)")
    parser.add_argument("--no-captions", action="store_true")
    parser.add_argument("--max-ref-seconds", type=int, default=30)
    args = parser.parse_args()

    for required in (args.image, args.voice, args.lessons):
        if not required.exists():
            sys.exit(f"File not found: {required}")
    if not (args.sadtalker_dir / "inference.py").exists():
        sys.exit(f"SadTalker not found at {args.sadtalker_dir}. Run setup_colab.sh first.")

    import torch  # type: ignore[import-not-found]  # Colab GPU runtime

    device = "cuda" if torch.cuda.is_available() else "cpu"
    if device == "cpu":
        print("WARNING: no GPU detected. Generation will be extremely slow.", flush=True)

    lessons = json.loads(args.lessons.read_text(encoding="utf-8"))["lessons"]
    if args.only:
        wanted = set(args.only)
        lessons = [lsn for lsn in lessons if slugify(lsn["title"]) in wanted]
        if not lessons:
            sys.exit(f"No lessons matched --only {args.only}")

    videos_dir = args.out / "videos"
    work_dir = args.out / "work"
    videos_dir.mkdir(parents=True, exist_ok=True)
    work_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = videos_dir / "manifest.json"
    manifest = load_manifest(manifest_path)

    reference = prepare_voice_reference(args.voice, work_dir, args.max_ref_seconds)
    cloner = VoiceCloner(device)
    captioner = None if args.no_captions else CaptionWriter(device)

    for index, lesson in enumerate(lessons, start=1):
        title = lesson["title"]
        slug = slugify(title)
        out_mp4 = videos_dir / f"{slug}.mp4"
        out_vtt = videos_dir / f"{slug}.vtt"
        print(f"\n[{index}/{len(lessons)}] {title}  ->  {slug}", flush=True)

        if out_mp4.exists() and not args.force:
            print("  already exists, skipping (use --force to regenerate)")
            continue

        started = time.time()
        speech = work_dir / f"{slug}.wav"
        cloner.synthesize(lesson["script"], reference, speech, args.language)

        raw_video = lip_sync(
            args.sadtalker_dir, args.image, speech, work_dir / f"sadtalker_{slug}",
            preprocess=args.preprocess, still=not args.no_still, enhancer=not args.no_enhancer,
            size=args.size, expression_scale=args.expression_scale,
        )
        finalize_video(raw_video, speech, out_mp4)

        has_captions = False
        if captioner:
            captioner.write_vtt(speech, out_vtt)
            has_captions = True

        manifest["videos"] = [v for v in manifest["videos"] if v["slug"] != slug]
        manifest["videos"].append({
            "slug": slug,
            "title": title,
            "video": f"{slug}.mp4",
            "captions": f"{slug}.vtt" if has_captions else None,
            "duration": probe_duration(out_mp4),
            "transcript": lesson["script"],
        })
        save_manifest(manifest_path, manifest)
        print(f"  done in {time.time() - started:.0f}s -> {out_mp4}", flush=True)

    print(f"\nAll done. Copy the contents of {videos_dir} into frontend/public/videos/")


if __name__ == "__main__":
    main()

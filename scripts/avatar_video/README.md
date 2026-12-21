# AI Avatar Lesson Video Generator

Generate lip-synced talking-avatar videos (`.mp4`) and WebVTT captions (`.vtt`) for all 23 lessons in **React 19 Interactive Mastery** using one portrait image and one voice sample.

## Files
- `lessons.json` — Spoken narration scripts for all 23 React 19 lessons.
- `generate_avatar_videos.ipynb` — Ready-to-run Google Colab notebook (T4 GPU).
- `setup_colab.sh` & `patch_sadtalker.py` — Installs XTTS-v2 (`coqui-tts`), `faster-whisper`, SadTalker, and GFPGAN.
- `generate_avatar_videos.py` — End-to-end CLI pipeline (voice prep → XTTS-v2 → SadTalker → faster-whisper → FFmpeg H.264/AAC).

## Step-by-Step (Google Colab — Free T4 GPU)
1. Push your repository to GitHub (or upload `scripts/avatar_video/` to Colab).
2. Open [Google Colab](https://colab.research.google.com/) and upload `scripts/avatar_video/generate_avatar_videos.ipynb`.
3. Select **Runtime → Change runtime type → T4 GPU**.
4. Run Cells 1–3 and upload your portrait (`avatar.jpg`) and voice sample (`voice.mp4` / `.wav`).
5. Run Cell 4 to test **1 lesson first** (`your-first-react-component-jsx`).
6. Run Cell 5 to generate all 23 lessons (resumable; already generated videos are skipped).
7. Run Cell 6 to download `lesson_videos.zip`, then unzip its `videos/` folder into:
   ```text
   frontend/public/videos/
   ```
   Example output:
   ```text
   frontend/public/videos/your-first-react-component-jsx.mp4
   frontend/public/videos/your-first-react-component-jsx.vtt
   frontend/public/videos/manifest.json
   ```

## How the Frontend Uses Them
- `LessonVideoPlayer.tsx` automatically looks for `/videos/<slug>.mp4` and `/videos/<slug>.vtt` (matching the lesson title).
- If a lesson's `.mp4` is present, it renders the HTML5 video player with captions and a transcript toggle.
- If a lesson's `.mp4` hasn't been generated yet, it automatically falls back to `CartoonTeacherAvatar`.
- **Hosting Tip**: If all 23 MP4s exceed GitHub's 100 MB file/repo comfort zone, host `videos/` on Cloudflare R2, S3, or Supabase Storage and set `VITE_VIDEO_BASE_URL=https://your-bucket-url/videos`.

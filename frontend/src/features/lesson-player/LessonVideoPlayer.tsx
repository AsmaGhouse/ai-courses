import { FileText, Sparkles, Video } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { CartoonTeacherAvatar, type AvatarState } from './CartoonTeacherAvatar';
import { LESSON_SPOKEN_SCRIPTS } from './lessonScripts';
import { getLessonVideoUrls } from './lessonVideo';

interface LessonVideoPlayerProps {
  lessonTitle: string;
  avatarState: AvatarState;
  transcript: string;
  onStateChange?: (next: AvatarState) => void;
  onPrepareSpeech?: () => Promise<string>;
  onVideoComplete?: () => void;
}

function formatVttTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function buildFallbackVtt(transcript: string, durationSeconds: number): string {
  const sentences = transcript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) {
    return 'WEBVTT\n\n1\n00:00:00.000 --> 00:00:10.000\nLesson audio playing.\n';
  }
  const leadIn = Math.min(0.4, durationSeconds * 0.02);
  const tailPad = Math.min(0.4, durationSeconds * 0.02);
  const usable = Math.max(1, durationSeconds - leadIn - tailPad);

  // Weight each sentence by word count + natural punctuation pauses (closer to TTS speech cadence)
  const weights = sentences.map((s) => {
    const words = s.split(/\s+/).filter(Boolean).length;
    const commas = (s.match(/[,;:]/g) || []).length;
    return words + commas * 0.7 + 1.4;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

  let cursor = leadIn;
  const lines = ['WEBVTT', ''];
  sentences.forEach((sentence, idx) => {
    const slice = (weights[idx] / totalWeight) * usable;
    const end = idx === sentences.length - 1 ? durationSeconds - tailPad : cursor + slice;
    lines.push(String(idx + 1));
    lines.push(`${formatVttTime(cursor)} --> ${formatVttTime(end)}`);
    lines.push(sentence);
    lines.push('');
    cursor = end;
  });
  return lines.join('\n');
}

export function LessonVideoPlayer({
  lessonTitle,
  avatarState,
  transcript,
  onStateChange,
  onPrepareSpeech,
  onVideoComplete,
}: LessonVideoPlayerProps) {
  const { slug, videoUrl, captionsUrl, posterUrl } = getLessonVideoUrls(lessonTitle);
  const fullTranscript = LESSON_SPOKEN_SCRIPTS[slug] || transcript;
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [videoAvailable, setVideoAvailable] = useState(true);
  const [useAvatarMode, setUseAvatarMode] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [hasRealVtt, setHasRealVtt] = useState<boolean | null>(null);
  const [trackSrc, setTrackSrc] = useState<string>('');
  const [videoDuration, setVideoDuration] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    setVideoAvailable(true);
    setUseAvatarMode(false);
    setHasRealVtt(null);
    setTrackSrc('');
    setVideoDuration(0);

    // Verify whether the .vtt file is genuine WEBVTT (Vite dev server returns 200 HTML for missing files)
    fetch(captionsUrl)
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (cancelled) return;
        const isVtt = text.trimStart().startsWith('WEBVTT');
        setHasRealVtt(isVtt);
        if (isVtt) {
          setTrackSrc(captionsUrl);
        }
      })
      .catch(() => {
        if (!cancelled) setHasRealVtt(false);
      });

    return () => {
      cancelled = true;
    };
  }, [videoUrl, captionsUrl]);

  // Wait for the real video duration before building the fallback WEBVTT so timing matches the full video
  useEffect(() => {
    if (hasRealVtt !== false || videoDuration <= 0) return;
    const vttText = buildFallbackVtt(fullTranscript, videoDuration);
    const blobUrl = URL.createObjectURL(new Blob([vttText], { type: 'text/vtt' }));
    setTrackSrc(blobUrl);
    return () => URL.revokeObjectURL(blobUrl);
  }, [hasRealVtt, fullTranscript, videoDuration]);

  if (!videoAvailable || useAvatarMode) {
    return (
      <div className="space-y-2">
        {videoAvailable && useAvatarMode && (
          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setUseAvatarMode(false)} className="px-3 py-1 text-xs">
              <Video className="h-3.5 w-3.5" /> Switch to Avatar Video
            </Button>
          </div>
        )}
        <CartoonTeacherAvatar
          state={avatarState}
          transcript={transcript}
          onStateChange={onStateChange}
          onPrepareSpeech={onPrepareSpeech}
        />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 px-5 py-3">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-indigo-600" />
          <h3 className="font-bold text-slate-900">AI Avatar Lesson Video</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => setShowTranscript((v) => !v)}
            className="px-3 py-1.5 text-xs"
          >
            <FileText className="h-3.5 w-3.5" />
            {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setUseAvatarMode(true)}
            className="px-3 py-1.5 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" /> Interactive AI Voice
          </Button>
        </div>
      </div>

      <div className="bg-slate-950">
        <video
          ref={videoRef}
          key={videoUrl}
          src={videoUrl}
          controls
          controlsList="nodownload"
          playsInline
          preload="metadata"
          poster={posterUrl}
          onContextMenu={(e) => e.preventDefault()}
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setVideoDuration(dur);
            }
          }}
          onDurationChange={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setVideoDuration(dur);
            }
          }}
          onPlay={() => onStateChange?.('speaking')}
          onPause={() => onStateChange?.('idle')}
          onEnded={() => {
            onStateChange?.('idle');
            onVideoComplete?.();
          }}
          onError={() => setVideoAvailable(false)}
          className="mx-auto max-h-[260px] w-full object-contain sm:max-h-[360px] lg:max-h-[440px]"
        >
          {trackSrc && (
            <track
              key={trackSrc}
              kind="captions"
              src={trackSrc}
              srcLang="en"
              label="English"
              default
            />
          )}
          Your browser does not support HTML5 video.
        </video>
      </div>

      {showTranscript && (
        <div className="border-t border-slate-100 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Lesson Transcript
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {fullTranscript}
          </p>
        </div>
      )}
    </div>
  );
}

import { FileText, Sparkles, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CartoonTeacherAvatar, type AvatarState } from './CartoonTeacherAvatar';
import { getLessonVideoUrls } from './lessonVideo';

interface LessonVideoPlayerProps {
  lessonTitle: string;
  avatarState: AvatarState;
  transcript: string;
  onStateChange?: (next: AvatarState) => void;
  onPrepareSpeech?: () => Promise<string>;
}

export function LessonVideoPlayer({
  lessonTitle,
  avatarState,
  transcript,
  onStateChange,
  onPrepareSpeech,
}: LessonVideoPlayerProps) {
  const { videoUrl, captionsUrl, posterUrl } = getLessonVideoUrls(lessonTitle);
  const [videoAvailable, setVideoAvailable] = useState(true);
  const [useAvatarMode, setUseAvatarMode] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    setVideoAvailable(true);
    setUseAvatarMode(false);
  }, [videoUrl]);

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
          <Badge tone="emerald">Captions Ready</Badge>
        </div>
        <div className="flex items-center gap-2">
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
          key={videoUrl}
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          poster={posterUrl}
          onPlay={() => onStateChange?.('speaking')}
          onPause={() => onStateChange?.('idle')}
          onEnded={() => onStateChange?.('idle')}
          onError={() => setVideoAvailable(false)}
          className="mx-auto max-h-[420px] w-full object-contain"
        >
          <track kind="captions" src={captionsUrl} srcLang="en" label="English" default />
          Your browser does not support HTML5 video.
        </video>
      </div>

      {showTranscript && (
        <div className="border-t border-slate-100 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Lesson Transcript
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {transcript}
          </p>
        </div>
      )}
    </div>
  );
}

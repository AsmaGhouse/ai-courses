import { Volume2, VolumeX, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export type AvatarState = 'idle' | 'speaking' | 'listening' | 'thinking';

interface CartoonTeacherAvatarProps {
  state: AvatarState;
  transcript: string;
  onStateChange?: (next: AvatarState) => void;
}

export function CartoonTeacherAvatar({
  state,
  transcript,
  onStateChange,
}: CartoonTeacherAvatarProps) {
  const [showTranscript, setShowTranscript] = useState(true);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  function toggleSpeech() {
    if (!speechSupported) return;
    if (isSpeakingAudio) {
      window.speechSynthesis.cancel();
      setIsSpeakingAudio(false);
      onStateChange?.('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(transcript);
    utterance.rate = 1.0;
    utterance.onstart = () => {
      setIsSpeakingAudio(true);
      onStateChange?.('speaking');
    };
    utterance.onend = () => {
      setIsSpeakingAudio(false);
      onStateChange?.('idle');
    };
    utterance.onerror = () => {
      setIsSpeakingAudio(false);
      onStateChange?.('idle');
    };
    window.speechSynthesis.speak(utterance);
  }

  const stateLabels: Record<AvatarState, string> = {
    idle: 'Ready to teach',
    speaking: 'Explaining lesson',
    listening: 'Listening to you',
    thinking: 'Thinking...',
  };

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Original Cartoon AI Teacher SVG */}
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-sm ring-1 ring-indigo-100">
          <svg
            viewBox="0 0 120 120"
            className={`h-24 w-24 ${state === 'speaking' ? 'animate-avatar-float' : ''}`}
            role="img"
            aria-label={`Nova, your AI programming teacher (${stateLabels[state]})`}
          >
            {/* Head */}
            <circle cx="60" cy="58" r="38" fill="#818cf8" />
            <circle cx="60" cy="60" r="32" fill="#fde68a" />
            {/* Hair / Hat */}
            <path d="M26 48 Q60 16 94 48 Q80 30 60 32 Q40 30 26 48 Z" fill="#312e81" />
            {/* Glasses */}
            <rect x="36" y="48" width="20" height="14" rx="5" fill="#fff" stroke="#1e1b4b" strokeWidth="2.5" />
            <rect x="64" y="48" width="20" height="14" rx="5" fill="#fff" stroke="#1e1b4b" strokeWidth="2.5" />
            <line x1="56" y1="55" x2="64" y2="55" stroke="#1e1b4b" strokeWidth="2.5" />
            {/* Eyes */}
            <circle cx="46" cy="55" r="3.5" fill="#1e1b4b" />
            <circle cx="74" cy="55" r="3.5" fill="#1e1b4b" />
            {/* Mouth changes by state */}
            {state === 'speaking' ? (
              <ellipse cx="60" cy="74" rx="8" ry="5" fill="#be123c" />
            ) : state === 'thinking' ? (
              <line x1="53" y1="74" x2="67" y2="72" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />
            ) : (
              <path d="M50 72 Q60 80 70 72" fill="none" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />
            )}
            {/* Antenna / AI Spark */}
            <line x1="60" y1="20" x2="60" y2="10" stroke="#a5b4fc" strokeWidth="3" />
            <circle
              cx="60"
              cy="8"
              r="5"
              fill={state === 'thinking' ? '#fbbf24' : state === 'speaking' ? '#34d399' : '#818cf8'}
            />
          </svg>
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900">Nova — AI Teacher</h3>
              <Badge tone={state === 'speaking' ? 'emerald' : state === 'thinking' ? 'amber' : 'indigo'}>
                {stateLabels[state]}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              {speechSupported && (
                <Button variant="secondary" onClick={toggleSpeech} className="px-3 py-1.5 text-xs">
                  {isSpeakingAudio ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {isSpeakingAudio ? 'Stop Voice' : 'Listen'}
                </Button>
              )}
              <Button
                variant="ghost"
                onClick={() => setShowTranscript((v) => !v)}
                className="px-3 py-1.5 text-xs"
              >
                <FileText className="h-3.5 w-3.5" />
                {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
              </Button>
            </div>
          </div>

          {showTranscript && (
            <p className="rounded-xl border border-indigo-100 bg-white/90 p-3 text-sm leading-relaxed text-slate-700">
              {transcript}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

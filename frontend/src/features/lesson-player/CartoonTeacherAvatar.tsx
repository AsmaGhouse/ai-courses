import { FileText, Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export type AvatarState = 'idle' | 'speaking' | 'listening' | 'thinking';

interface CartoonTeacherAvatarProps {
  state: AvatarState;
  transcript: string;
  onStateChange?: (next: AvatarState) => void;
  onPrepareSpeech?: () => Promise<string>;
}

function cleanForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function CartoonTeacherAvatar({
  state,
  transcript,
  onStateChange,
  onPrepareSpeech,
}: CartoonTeacherAvatarProps) {
  const [showTranscript, setShowTranscript] = useState(true);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [isPlayingRecorded, setIsPlayingRecorded] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [fullScript, setFullScript] = useState<string | null>(null);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [voiceFileAvailable, setVoiceFileAvailable] = useState(true);
  const [voiceLevel, setVoiceLevel] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioGraphRef = useRef<{
    ctx: AudioContext;
    analyser: AnalyserNode;
  } | null>(null);
  const rafRef = useRef<number | null>(null);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const baseUrl = import.meta.env.BASE_URL || '/';
  const avatarUrl = `${baseUrl}assets/avatar.jpg`;
  const voiceUrl = `${baseUrl}assets/voice.mp4`;

  function stopVisualizer() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setVoiceLevel(0);
  }

  function startVisualizer() {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (!audioGraphRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        audioGraphRef.current = { ctx, analyser };
      }

      if (audioGraphRef.current.ctx.state === 'suspended') {
        audioGraphRef.current.ctx.resume();
      }

      const { analyser } = audioGraphRef.current;
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          sum += data[i];
        }
        const normalized = Math.min(1, sum / (data.length * 140));
        setVoiceLevel(normalized);
        rafRef.current = requestAnimationFrame(tick);
      };

      stopVisualizer();
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // If Web Audio API is unavailable, fallback to CSS speaking state
      setVoiceLevel(0.4);
    }
  }

  useEffect(() => {
    setFullScript(null);
    setIsSpeakingAudio(false);
    setIsPlayingRecorded(false);
    stopVisualizer();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
  }, [transcript, speechSupported]);

  useEffect(() => {
    return () => {
      stopVisualizer();
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  function toggleRecordedVoice() {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlayingRecorded) {
      audio.pause();
      stopVisualizer();
      setIsPlayingRecorded(false);
      onStateChange?.('idle');
      return;
    }
    if (speechSupported) {
      window.speechSynthesis.cancel();
      setIsSpeakingAudio(false);
    }
    audio
      .play()
      .then(() => {
        setIsPlayingRecorded(true);
        onStateChange?.('speaking');
        startVisualizer();
      })
      .catch(() => {
        setVoiceFileAvailable(false);
        setIsPlayingRecorded(false);
        stopVisualizer();
        onStateChange?.('idle');
      });
  }

  async function toggleAiSpeech() {
    if (!speechSupported) return;
    if (isPlayingRecorded && audioRef.current) {
      audioRef.current.pause();
      stopVisualizer();
      setIsPlayingRecorded(false);
    }
    if (isSpeakingAudio) {
      window.speechSynthesis.cancel();
      setIsSpeakingAudio(false);
      onStateChange?.('idle');
      return;
    }

    let textToSpeak = fullScript || transcript;
    if (!fullScript && onPrepareSpeech) {
      setIsPreparing(true);
      onStateChange?.('thinking');
      try {
        const prepared = await onPrepareSpeech();
        if (prepared) {
          textToSpeak = prepared;
          setFullScript(prepared);
        }
      } catch {
        textToSpeak = transcript;
      } finally {
        setIsPreparing(false);
      }
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanForSpeech(textToSpeak));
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

  const avatarScale =
    !prefersReducedMotion && isPlayingRecorded ? 1 + voiceLevel * 0.06 : 1;

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-5 shadow-sm">
      <audio
        ref={audioRef}
        src={voiceUrl}
        preload="metadata"
        onEnded={() => {
          stopVisualizer();
          setIsPlayingRecorded(false);
          onStateChange?.('idle');
        }}
        onError={() => setVoiceFileAvailable(false)}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Audio-synced Avatar */}
        <div
          style={{
            transform: `scale(${avatarScale.toFixed(3)})`,
            boxShadow:
              isPlayingRecorded || state === 'speaking'
                ? `0 0 ${12 + Math.round(voiceLevel * 20)}px rgba(16, 185, 129, ${0.35 + voiceLevel * 0.45})`
                : undefined,
          }}
          className={`relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-2 transition-transform duration-75 ${
            state === 'speaking'
              ? 'ring-emerald-400'
              : state === 'thinking'
                ? 'ring-amber-400'
                : 'ring-indigo-100'
          }`}
        >
          {!avatarImgFailed ? (
            <img
              src={avatarUrl}
              alt={`CartoonTeacherAvatar (${stateLabels[state]})`}
              onError={() => setAvatarImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <svg
              viewBox="0 0 120 120"
              className="h-24 w-24 p-2"
              role="img"
              aria-label={`CartoonTeacherAvatar (${stateLabels[state]})`}
            >
              <circle cx="60" cy="58" r="38" fill="#818cf8" />
              <circle cx="60" cy="60" r="32" fill="#fde68a" />
              <path d="M26 48 Q60 16 94 48 Q80 30 60 32 Q40 30 26 48 Z" fill="#312e81" />
              <rect x="36" y="48" width="20" height="14" rx="5" fill="#fff" stroke="#1e1b4b" strokeWidth="2.5" />
              <rect x="64" y="48" width="20" height="14" rx="5" fill="#fff" stroke="#1e1b4b" strokeWidth="2.5" />
              <line x1="56" y1="55" x2="64" y2="55" stroke="#1e1b4b" strokeWidth="2.5" />
              <circle cx="46" cy="55" r="3.5" fill="#1e1b4b" />
              <circle cx="74" cy="55" r="3.5" fill="#1e1b4b" />
              {state === 'speaking' ? (
                <ellipse cx="60" cy="74" rx="8" ry="5" fill="#be123c" />
              ) : state === 'thinking' ? (
                <line x1="53" y1="74" x2="67" y2="72" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />
              ) : (
                <path d="M50 72 Q60 80 70 72" fill="none" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />
              )}
              <line x1="60" y1="20" x2="60" y2="10" stroke="#a5b4fc" strokeWidth="3" />
              <circle
                cx="60"
                cy="8"
                r="5"
                fill={state === 'thinking' ? '#fbbf24' : state === 'speaking' ? '#34d399' : '#818cf8'}
              />
            </svg>
          )}

          {/* Live voice equalizer bar overlay synced to MP4 audio */}
          {isPlayingRecorded && (
            <div className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-end gap-1 rounded-full bg-slate-900/75 px-2 py-1 backdrop-blur-sm">
              {[0.5, 0.9, 1.0, 0.8, 0.6].map((mult, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.max(4, Math.round(4 + voiceLevel * 14 * mult))}px` }}
                  className="w-1 rounded-full bg-emerald-400 transition-all duration-75"
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900">CartoonTeacherAvatar</h3>
              <Badge tone={state === 'speaking' ? 'emerald' : state === 'thinking' ? 'amber' : 'indigo'}>
                {stateLabels[state]}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={toggleRecordedVoice} className="px-3 py-1.5 text-xs">
                {isPlayingRecorded ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlayingRecorded ? 'Pause Voice' : 'Play Avatar Voice'}
              </Button>
              {speechSupported && (
                <Button
                  variant="secondary"
                  onClick={toggleAiSpeech}
                  disabled={isPreparing}
                  className="px-3 py-1.5 text-xs"
                >
                  {isPreparing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isSpeakingAudio ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  {isPreparing ? 'Preparing...' : isSpeakingAudio ? 'Stop AI Voice' : 'Explain Lesson (AI)'}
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

          {!voiceFileAvailable && (
            <p className="text-xs text-amber-700">
              Place your MP4 voice file at <code>frontend/public/assets/voice.mp4</code> to play the recorded voice.
            </p>
          )}

          {showTranscript && (
            <p className="max-h-40 overflow-y-auto whitespace-pre-line rounded-xl border border-indigo-100 bg-white/90 p-3 text-sm leading-relaxed text-slate-700">
              {fullScript || transcript}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

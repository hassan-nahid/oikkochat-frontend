import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useLiteMode } from '../../hooks/useLiteMode';

const VOICE_PLAY_EVENT = 'oikko:voice-play';

interface VoiceMessageBubbleProps {
  src: string;
  durationHint?: number;
  isOutgoing: boolean;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function VoiceMessageBubble({
  src,
  durationHint,
  isOutgoing,
}: VoiceMessageBubbleProps) {
  const isLite = useLiteMode();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState<number>(durationHint || 0);
  const [currentTime, setCurrentTime] = useState(0);

  const bars = useMemo(() => {
    let seed = 1;
    for (let i = 0; i < src.length; i++) {
      seed = (seed * 31 + src.charCodeAt(i)) % 997;
    }
    return Array.from({ length: 26 }, (_, i) => {
      const h = 6 + Math.abs(Math.sin((i + 1) * 1.45 + seed * 0.13)) * 20;
      return Math.round(h);
    });
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onTime = () => {
      setCurrentTime(audio.currentTime);
      if (audio.duration > 0) {
        setProgress(audio.currentTime / audio.duration);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };

    const onOtherVoicePlay = (e: Event) => {
      const activeEl = (e as CustomEvent<HTMLAudioElement>).detail;
      if (activeEl !== audio && !audio.paused) {
        audio.pause();
        setPlaying(false);
      }
    };

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    window.addEventListener(VOICE_PLAY_EVENT, onOtherVoicePlay);
    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
      window.removeEventListener(VOICE_PLAY_EVENT, onOtherVoicePlay);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      window.dispatchEvent(new CustomEvent<HTMLAudioElement>(VOICE_PLAY_EVENT, { detail: audio }));
      audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const handleSeek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    audio.currentTime = ratio * audio.duration;
    setProgress(ratio);
  };

  return (
    <div className="flex min-w-[215px] max-w-[270px] items-center gap-3 pb-1">
      <audio ref={audioRef} src={src} preload={isLite ? 'none' : 'metadata'} />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-[#06130e] shadow-sm transition hover:scale-105"
      >
        {playing ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        )}
      </button>

      <div
        className={`flex h-8 flex-1 items-center gap-[2.5px] ${
          isOutgoing ? 'text-white' : 'text-[var(--ac)]'
        }`}
      >
        {bars.map((height, idx) => {
          const ratio = (idx + 1) / bars.length;
          const filled = ratio <= progress;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSeek(idx / bars.length)}
              aria-label={`Seek ${Math.round(ratio * 100)}%`}
              className="flex h-full flex-1 cursor-pointer items-center justify-center"
            >
              <span
                className={`block w-[3px] rounded-full bg-current transition-opacity duration-150 ${
                  filled ? 'opacity-100' : 'opacity-35'
                }`}
                style={{ height: `${height}px` }}
              />
            </button>
          );
        })}
      </div>

      <span className="shrink-0 font-mono text-[11px] font-semibold opacity-80 tabular-nums">
        {playing ? formatSec(currentTime) : formatSec(duration)}
      </span>
    </div>
  );
}

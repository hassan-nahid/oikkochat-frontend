import { useEffect, useState } from 'react';
import UserAvatar from '../ui/UserAvatar';
import { useLiteMode } from '../../hooks/useLiteMode';

interface RadialAudioEqualizerProps {
  name: string;
  picture?: string | null;
  live: boolean;
}

const BAR_COUNT = 56;

export default function RadialAudioEqualizer({
  name,
  picture,
  live,
}: RadialAudioEqualizerProps) {
  const isLite = useLiteMode();
  const [heights, setHeights] = useState<number[]>(() => Array.from({ length: BAR_COUNT }, () => 7));
  const [amp, setAmp] = useState(1);

  useEffect(() => {
    if (isLite) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      let sum = 0;
      const next = Array.from({ length: BAR_COUNT }, (_, i) => {
        const h = live
          ? 8 + Math.abs(Math.sin(now / 260 + i * 0.5)) * Math.random() * 34
          : 5 + Math.sin(now / 500 + i) * 2.5;
        sum += h;
        return Math.round(h);
      });
      setHeights(next);
      setAmp(live ? Number((1 + sum / BAR_COUNT / 90).toFixed(2)) : 1);
    }, 105);

    return () => window.clearInterval(interval);
  }, [live, isLite]);

  if (isLite) {
    return (
      <div className="relative mb-2 grid h-[220px] w-[220px] place-items-center sm:h-[260px] sm:w-[260px]">
        <div
          aria-hidden="true"
          className="absolute h-[176px] w-[176px] rounded-full border-2 border-[var(--ac)]/35 sm:h-[196px] sm:w-[196px]"
        />
        <div className="relative z-10 rounded-full shadow-[0_0_0_6px_rgba(255,255,255,0.08)]">
          <UserAvatar
            src={picture}
            name={name}
            className="h-[136px] w-[136px] sm:h-[150px] sm:w-[150px]"
            textClassName="text-[44px] sm:text-[50px]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative mb-2 grid h-[260px] w-[260px] place-items-center sm:h-[300px] sm:w-[300px]">
      {/* Breathing radial glow */}
      <div
        aria-hidden="true"
        className="absolute h-[200px] w-[200px] rounded-full transition-transform duration-100"
        style={{
          background: 'radial-gradient(circle, color-mix(in srgb, var(--ac) 45%, transparent), transparent 70%)',
          transform: `scale(${amp})`,
        }}
      />

      {/* 56-bar circular equalizer */}
      {heights.map((h, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 h-0 w-0"
          style={{ transform: `rotate(${(i * 360) / BAR_COUNT}deg)` }}
        >
          <span
            className="absolute -left-[2px] bottom-[84px] block w-[4px] rounded-[3px] transition-[height] duration-100 sm:bottom-[90px]"
            style={{
              height: `${h}px`,
              background: 'linear-gradient(var(--ac), var(--ac2))',
            }}
          />
        </div>
      ))}

      {/* Center Avatar */}
      <div className="relative z-10 rounded-full shadow-[0_0_0_6px_rgba(255,255,255,0.08),0_20px_60px_rgba(0,0,0,0.65)]">
        <UserAvatar
          src={picture}
          name={name}
          className="h-[136px] w-[136px] sm:h-[150px] sm:w-[150px]"
          textClassName="text-[44px] sm:text-[50px]"
        />
      </div>
    </div>
  );
}

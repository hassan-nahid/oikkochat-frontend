import { useState } from 'react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  textClassName?: string;
}

const AVATAR_TONES = [
  'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'bg-sky-500/20 text-sky-300 border-sky-500/30',
  'bg-teal-500/20 text-teal-300 border-teal-500/30',
  'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  'bg-rose-500/20 text-rose-300 border-rose-500/30',
];

function getInitials(name?: string | null): string {
  const clean = (name || '').trim();
  if (!clean) return 'U';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getToneClass(name?: string | null): string {
  const clean = (name || 'U').trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export default function UserAvatar({
  src,
  name,
  className = 'h-10 w-10',
  textClassName = 'text-xs',
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);
  const initials = getInitials(name);
  const tone = getToneClass(name);

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold tracking-tight select-none ${
        showImage ? 'border-white/10 bg-zinc-800' : tone
      } ${className}`}
    >
      {showImage ? (
        <img
          src={src!}
          alt={name || 'User'}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src!)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className={textClassName}>{initials}</span>
      )}
    </div>
  );
}

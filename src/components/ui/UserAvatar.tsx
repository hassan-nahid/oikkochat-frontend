import { useState } from 'react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  textClassName?: string;
  isOnline?: boolean;
}

const V3_GRADIENTS: [string, string][] = [
  ['#ff9a8b', '#ff5d8f'],
  ['#d9b38c', '#a8714a'],
  ['#7cc4ff', '#5b9dff'],
  ['#3dffb5', '#19b98a'],
  ['#b69cff', '#7b5cff'],
  ['#ffd27a', '#ff9a4a'],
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

function getGradientPair(name?: string | null): [string, string] {
  const clean = (name || 'U').trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return V3_GRADIENTS[hash % V3_GRADIENTS.length];
}

export default function UserAvatar({
  src,
  name,
  className = 'h-11 w-11',
  textClassName = 'text-sm',
  isOnline = false,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);
  const initials = getInitials(name);
  const [g0, g1] = getGradientPair(name);

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full font-extrabold tracking-tight text-[#06130e] select-none"
        style={
          showImage
            ? { background: '#10181f', border: '1px solid rgba(255,255,255,0.1)' }
            : { background: `linear-gradient(135deg, ${g0}, ${g1})` }
        }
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
      {isOnline && (
        <span
          aria-label="Online"
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-[2.5px] border-[#0b1015] bg-[var(--ac)]"
        />
      )}
    </div>
  );
}

import { Lock } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function BrandLogo({
  compact = false,
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const boxSize =
    size === 'lg'
      ? 'h-10 w-10 rounded-[13px]'
      : size === 'sm'
        ? 'h-7 w-7 rounded-[9px]'
        : 'h-8 w-8 rounded-[10px]';
  const iconSize = size === 'lg' ? 'h-4.5 w-4.5' : size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const textSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-[18px]';

  return (
    <div
      className={`inline-flex items-center gap-2.5 font-extrabold tracking-[-0.02em] select-none ${textSize} ${className}`}
    >
      <span
        className={`grid shrink-0 place-items-center text-[#03140d] shadow-sm ${boxSize}`}
        style={{ background: 'linear-gradient(135deg, var(--ac), var(--ac2))' }}
      >
        <Lock className={iconSize} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="text-[#eef3f6]">
          Oikko<em className="not-italic text-[var(--ac)]">.me</em>
        </span>
      )}
    </div>
  );
}

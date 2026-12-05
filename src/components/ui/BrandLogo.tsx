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
        : 'h-8.5 w-8.5 rounded-[11px]';
  const svgSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4.5 w-4.5' : 'h-5 w-5';
  const textSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-[18px]';

  return (
    <div
      className={`inline-flex items-center gap-2.5 font-extrabold tracking-[-0.02em] select-none ${textSize} ${className}`}
    >
      <span
        className={`grid shrink-0 place-items-center shadow-[0_6px_20px_color-mix(in_srgb,var(--ac)_28%,transparent)] ${boxSize}`}
        style={{ background: 'linear-gradient(135deg, var(--ac), var(--ac2))' }}
      >
        <svg
          className={svgSize}
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
        >
          {/* Bespoke Oikko.me Speech-O Unity Mark */}
          <path
            d="M18 6C11.373 6 6 11.223 6 17.667C6 20.28 6.882 22.693 8.373 24.64L6.8 29.6C6.633 30.12 7.127 30.6 7.64 30.42L12.787 28.613C14.373 29.08 16.147 29.333 18 29.333C24.627 29.333 30 24.11 30 17.667C30 11.223 24.627 6 18 6Z"
            stroke="#03140d"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="17.667" r="4.1" fill="#03140d" />
          <circle cx="18" cy="17.667" r="1.6" fill="var(--ac)" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[#eef3f6]">
          Oikko<em className="not-italic text-[var(--ac)]">.me</em>
        </span>
      )}
    </div>
  );
}

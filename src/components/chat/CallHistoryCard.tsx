import { Phone, PhoneMissed, Video } from 'lucide-react';

interface CallHistoryCardProps {
  title: string;
  subtitle: string;
  isMissed: boolean;
  isVideo: boolean;
  isOutgoing: boolean;
  onCallBack?: () => void;
}

export default function CallHistoryCard({
  title,
  subtitle,
  isMissed,
  isVideo,
  isOutgoing,
  onCallBack,
}: CallHistoryCardProps) {
  return (
    <div
      className={`animate-oikko-pop mt-1.5 flex items-center gap-3 rounded-[22px] border px-3.5 py-3 ${
        isOutgoing ? 'self-end' : 'self-start'
      } ${
        isMissed
          ? 'border-[#ff6b7d]/30 bg-[#ff6b7d]/[0.06]'
          : 'border-white/[0.08] bg-white/[0.045]'
      }`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] ${
          isMissed ? 'bg-[#ff6b7d]/15 text-[#ff6b7d]' : 'text-[var(--ac)]'
        }`}
        style={
          isMissed
            ? undefined
            : { background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }
        }
      >
        {isMissed ? (
          <PhoneMissed className="h-5 w-5" />
        ) : isVideo ? (
          <Video className="h-5 w-5" />
        ) : (
          <Phone className="h-5 w-5" />
        )}
      </span>

      <div className="min-w-0 pr-1">
        <p className={`text-sm font-bold leading-tight ${isMissed ? 'text-[#ff6b7d]' : 'text-[#eef3f6]'}`}>
          {title}
        </p>
        <p className="mt-0.5 text-xs text-[#8895a1]">{subtitle}</p>
      </div>

      {onCallBack && (
        <button
          type="button"
          onClick={onCallBack}
          className="oikko-btn-ghost shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs"
        >
          Call back
        </button>
      )}
    </div>
  );
}

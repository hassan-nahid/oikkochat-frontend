import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  maxWidthClass?: string;
  alignTop?: boolean;
  dismissible?: boolean;
  children: ReactNode;
}

export default function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-[500px]',
  alignTop = false,
  dismissible = true,
  children,
}: GlassModalProps) {
  useEffect(() => {
    if (!open || !dismissible) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
      className={`animate-oikko-fade fixed inset-0 z-50 flex overflow-y-auto bg-[#020507]/70 px-4 pb-[max(16px,env(safe-area-inset-bottom,0px))] pt-[max(16px,env(safe-area-inset-top,0px))] backdrop-blur-xl ${
        alignTop ? 'items-start pt-[max(12vh,env(safe-area-inset-top,0px))]' : 'items-center justify-center'
      }`}
    >
      <div
        className={`oikko-glass-strong animate-oikko-pop my-auto mx-auto w-full overflow-hidden rounded-[28px] ${maxWidthClass}`}
      >
        {(title || icon) && (
          <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-4">
            {icon && (
              <div
                className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] text-[var(--ac)]"
                style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
              >
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              {title && <h2 className="truncate text-base font-extrabold text-[#eef3f6]">{title}</h2>}
              {subtitle && <p className="truncate text-xs text-[#8895a1]">{subtitle}</p>}
            </div>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

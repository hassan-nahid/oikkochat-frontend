import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { Download, X } from 'lucide-react';

interface MediaLightboxProps {
  media: { url: string; type: 'image' | 'video'; name?: string } | null;
  onClose: () => void;
}

export default function MediaLightbox({ media, onClose }: MediaLightboxProps) {
  const [dragY, setDragY] = useState(0);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!media) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [media, onClose]);

  if (!media) return null;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0) {
      setDragY(delta);
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 90) {
      setDragY(0);
      touchStartYRef.current = null;
      onClose();
      return;
    }
    setDragY(0);
    touchStartYRef.current = null;
  };

  const backdropOpacity = Math.max(0.35, 0.94 - dragY / 420);

  return (
    <div
      className="animate-oikko-fade fixed inset-0 z-[90] flex h-[100dvh] flex-col backdrop-blur-xl"
      style={{ backgroundColor: `rgba(2, 5, 7, ${backdropOpacity})` }}
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Safe-area aware top bar so Close & Download buttons never collide with status bar or camera cutout */}
      <div
        className="flex items-center justify-between gap-3 bg-gradient-to-b from-black/75 via-black/40 to-transparent px-4 pb-3 pt-[max(20px,calc(env(safe-area-inset-top,0px)+14px))] text-[#eef3f6] sm:pt-4"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="oikko-glass max-w-[62vw] truncate rounded-full px-3.5 py-1.5 text-xs font-bold sm:max-w-[70vw] sm:px-4">
          {media.name || 'Media preview'}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={media.url}
            download={media.name || 'download'}
            target="_blank"
            rel="noopener noreferrer"
            className="oikko-glass grid h-11 w-11 place-items-center rounded-[15px] text-[#eef3f6] transition active:scale-95 hover:bg-white/[0.14]"
            title="Download"
            aria-label="Download media"
          >
            <Download className="h-4.5 w-4.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="oikko-glass grid h-11 w-11 cursor-pointer place-items-center rounded-[15px] text-[#eef3f6] transition active:scale-95 hover:bg-white/[0.14]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 items-center justify-center overflow-hidden px-3 pb-[max(20px,env(safe-area-inset-bottom,0px))] pt-2 sm:p-4"
        style={{
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0) scale(${Math.max(0.88, 1 - dragY / 900)})` : undefined,
          transition: dragY === 0 ? 'transform 0.2s ease-out' : 'none',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {media.type === 'image' ? (
          <img
            src={media.url}
            alt={media.name || 'Preview'}
            className="animate-oikko-pop max-h-[78dvh] max-w-[94vw] rounded-[22px] border border-white/[0.08] object-contain shadow-2xl sm:max-h-[84vh] sm:max-w-[92vw]"
          />
        ) : (
          <video
            src={media.url}
            controls
            autoPlay
            playsInline
            className="animate-oikko-pop max-h-[78dvh] max-w-[94vw] rounded-[22px] border border-white/[0.08] shadow-2xl sm:max-h-[84vh] sm:max-w-[92vw]"
          />
        )}
      </div>
    </div>
  );
}

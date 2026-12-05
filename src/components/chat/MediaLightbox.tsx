import { useEffect } from 'react';
import { Download, X } from 'lucide-react';

interface MediaLightboxProps {
  media: { url: string; type: 'image' | 'video'; name?: string } | null;
  onClose: () => void;
}

export default function MediaLightbox({ media, onClose }: MediaLightboxProps) {
  useEffect(() => {
    if (!media) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [media, onClose]);

  if (!media) return null;

  return (
    <div
      className="animate-oikko-fade fixed inset-0 z-50 flex flex-col bg-[#020507]/90 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between px-4 py-3.5 text-[#eef3f6]"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="oikko-glass max-w-[70vw] truncate rounded-full px-4 py-1.5 text-xs font-bold">
          {media.name || 'Media preview'}
        </span>
        <div className="flex items-center gap-2">
          <a
            href={media.url}
            download={media.name || 'download'}
            target="_blank"
            rel="noopener noreferrer"
            className="oikko-glass grid h-10 w-10 place-items-center rounded-[14px] text-[#eef3f6] transition hover:bg-white/[0.14]"
            title="Download"
          >
            <Download className="h-4.5 w-4.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="oikko-glass grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#eef3f6] transition hover:bg-white/[0.14]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {media.type === 'image' ? (
          <img
            src={media.url}
            alt={media.name || 'Preview'}
            className="animate-oikko-pop max-h-[84vh] max-w-[92vw] rounded-[24px] border border-white/[0.08] object-contain shadow-2xl"
          />
        ) : (
          <video
            src={media.url}
            controls
            autoPlay
            className="animate-oikko-pop max-h-[84vh] max-w-[92vw] rounded-[24px] border border-white/[0.08] shadow-2xl"
          />
        )}
      </div>
    </div>
  );
}

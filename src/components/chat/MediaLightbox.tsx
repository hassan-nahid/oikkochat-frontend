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
      className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between px-4 py-3 text-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="truncate text-sm font-medium">{media.name || 'Media preview'}</span>
        <div className="flex items-center gap-2">
          <a
            href={media.url}
            download={media.name || 'download'}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg p-2 text-zinc-300 hover:bg-zinc-800 hover:text-white"
            title="Download"
          >
            <Download className="h-4.5 w-4.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-300 hover:bg-zinc-800 hover:text-white"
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
            className="max-h-[85vh] max-w-[92vw] rounded-xl object-contain"
          />
        ) : (
          <video
            src={media.url}
            controls
            autoPlay
            className="max-h-[85vh] max-w-[92vw] rounded-xl"
          />
        )}
      </div>
    </div>
  );
}

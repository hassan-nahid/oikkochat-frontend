import { useEffect, useMemo, useState } from 'react';
import { FileText, Send, X, Film, Music, Lock } from 'lucide-react';

interface AttachmentPreviewModalProps {
  file: File | null;
  isEncrypted?: boolean;
  uploading?: boolean;
  progress?: number;
  onClose: () => void;
  onSend: (file: File, caption: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AttachmentPreviewModal({
  file,
  isEncrypted,
  uploading = false,
  progress = 0,
  onClose,
  onSend,
}: AttachmentPreviewModalProps) {
  const [caption, setCaption] = useState('');

  const previewUrl = useMemo(() => {
    if (!file) return null;
    if (file.type.startsWith('image/') || file.type.startsWith('video/') || file.type.startsWith('audio/')) {
      return URL.createObjectURL(file);
    }
    return null;
  }, [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!file) return null;

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const isAudio = file.type.startsWith('audio/');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    onSend(file, caption.trim());
    setCaption('');
  };

  return (
    <div className="animate-oikko-fade fixed inset-0 z-50 flex items-center justify-center bg-[#020507]/75 p-4 backdrop-blur-xl">
      <div className="oikko-glass-strong animate-oikko-pop w-full max-w-lg overflow-hidden rounded-[28px] text-[#eef3f6]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-bold">{file.name}</span>
            <span className="shrink-0 text-xs text-[#8895a1]">({formatBytes(file.size)})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-[12px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6] disabled:opacity-50"
            aria-label="Close preview"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex max-h-[55vh] items-center justify-center bg-black/30 p-4">
          {isImage && previewUrl && (
            <img src={previewUrl} alt={file.name} className="max-h-[48vh] rounded-2xl object-contain" />
          )}
          {isVideo && previewUrl && (
            <video src={previewUrl} controls className="max-h-[48vh] rounded-2xl" />
          )}
          {isAudio && previewUrl && (
            <div className="flex flex-col items-center gap-3 py-6">
              <div
                className="grid h-14 w-14 place-items-center rounded-2xl text-[var(--ac)]"
                style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
              >
                <Music className="h-7 w-7" />
              </div>
              <audio src={previewUrl} controls className="w-72" />
            </div>
          )}
          {!isImage && !isVideo && !isAudio && (
            <div className="flex flex-col items-center gap-2.5 py-10 text-[#eef3f6]">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/[0.06] text-[var(--ac)]">
                {file.type.includes('video') ? (
                  <Film className="h-8 w-8" />
                ) : (
                  <FileText className="h-8 w-8" />
                )}
              </div>
              <p className="text-sm font-bold">{file.name}</p>
              <p className="text-xs text-[#8895a1]">{formatBytes(file.size)}</p>
            </div>
          )}
        </div>

        {uploading && (
          <div className="px-5 pt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[var(--ac)] transition-all duration-150"
                style={{ width: `${Math.max(progress, 10)}%` }}
              />
            </div>
            <p className="mt-1 text-right text-[11px] text-[#8895a1] tabular-nums">
              Uploading… {progress}%
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-white/[0.08] p-3.5">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption…"
            disabled={uploading}
            className="flex-1 rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
          />
          <button
            type="submit"
            disabled={uploading}
            className="oikko-btn-primary flex cursor-pointer items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm disabled:opacity-50"
          >
            {isEncrypted && <Lock className="h-3.5 w-3.5" />}
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}

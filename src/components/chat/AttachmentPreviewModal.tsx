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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-[#131720] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-sm font-medium">{file.name}</span>
            <span className="shrink-0 text-xs text-zinc-400">({formatBytes(file.size)})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
            aria-label="Close preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex max-h-[55vh] items-center justify-center bg-[#0B0E14] p-4">
          {isImage && previewUrl && (
            <img src={previewUrl} alt={file.name} className="max-h-[48vh] rounded-xl object-contain" />
          )}
          {isVideo && previewUrl && (
            <video src={previewUrl} controls className="max-h-[48vh] rounded-xl" />
          )}
          {isAudio && previewUrl && (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <Music className="h-7 w-7" />
              </div>
              <audio src={previewUrl} controls className="w-72" />
            </div>
          )}
          {!isImage && !isVideo && !isAudio && (
            <div className="flex flex-col items-center gap-2.5 py-10 text-zinc-300">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800">
                {file.type.includes('video') ? (
                  <Film className="h-8 w-8 text-emerald-400" />
                ) : (
                  <FileText className="h-8 w-8 text-emerald-400" />
                )}
              </div>
              <p className="text-sm font-medium">{file.name}</p>
              <p className="text-xs text-zinc-400">{formatBytes(file.size)}</p>
            </div>
          )}
        </div>

        {uploading && (
          <div className="px-4 pt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-150"
                style={{ width: `${Math.max(progress, 10)}%` }}
              />
            </div>
            <p className="mt-1 text-right text-[11px] text-zinc-400 tabular-nums">
              Uploading... {progress}%
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-zinc-800 p-3">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption..."
            disabled={uploading}
            className="flex-1 rounded-xl border border-zinc-700 bg-[#0B0E14] px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={uploading}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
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

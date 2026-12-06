import { useEffect, useRef, useState } from 'react';
import { Mic, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { isLiteModeActive } from '../../lib/performanceMode';
import { hapticTap } from '../../lib/haptics';

interface VoiceRecorderProps {
  onSendVoice: (audioFile: File, durationSec: number) => void;
  onRecordingChange?: (recording: boolean) => void;
  disabled?: boolean;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function VoiceRecorder({
  onSendVoice,
  onRecordingChange,
  disabled = false,
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [waveHeights, setWaveHeights] = useState<number[]>(() =>
    Array.from({ length: 24 }, () => 10)
  );

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const waveRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const cancelledRef = useRef(false);

  const cleanup = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (waveRef.current) {
      window.clearInterval(waveRef.current);
      waveRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setIsRecording(false);
    onRecordingChange?.(false);
    setElapsed(0);
    elapsedRef.current = 0;
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore unmount stop errors
        }
      }
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (waveRef.current) window.clearInterval(waveRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    if (disabled) return;
    if (typeof MediaRecorder === 'undefined') {
      toast.error('Voice recording is not supported on this device');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const candidateMimes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const supportedMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? candidateMimes.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);
      const activeMime = recorder.mimeType || supportedMime || 'audio/webm';
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      cancelledRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const wasCancelled = cancelledRef.current;
        const duration = Math.max(elapsedRef.current, 1);
        const blob = new Blob(chunksRef.current, { type: activeMime });
        cleanup();

        if (!wasCancelled && blob.size > 0) {
          const ext = activeMime.includes('mp4')
            ? 'm4a'
            : activeMime.includes('ogg')
              ? 'ogg'
              : 'webm';
          const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: activeMime });
          onSendVoice(file, duration);
        }
      };

      recorder.start();
      hapticTap();
      setIsRecording(true);
      onRecordingChange?.(true);
      elapsedRef.current = 0;
      setElapsed(0);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
      }, 1000);

      const waveIntervalMs = isLiteModeActive() ? 350 : 120;
      waveRef.current = window.setInterval(() => {
        setWaveHeights(Array.from({ length: 24 }, () => Math.round(5 + Math.random() * 22)));
      }, waveIntervalMs);
    } catch {
      toast.error('Microphone permission denied');
      cleanup();
    }
  };

  const stopAndSend = () => {
    cancelledRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanup();
    }
  };

  if (isRecording) {
    return (
      <div className="flex w-full min-w-0 items-center gap-2.5 pl-1">
        <button
          type="button"
          onClick={cancelRecording}
          className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-[#ff6b7d]/15 hover:text-[#ff6b7d]"
          title="Cancel recording"
          aria-label="Cancel recording"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#ff6b7d]" />

        <span className="shrink-0 font-mono text-sm font-extrabold text-[#eef3f6] tabular-nums">
          {formatTimer(elapsed)}
        </span>

        <div className="flex h-7 min-w-0 flex-1 items-center gap-[3px] overflow-hidden">
          {waveHeights.map((h, i) => (
            <span
              key={i}
              className="w-[3px] flex-1 rounded-full bg-[var(--ac)] transition-[height] duration-100"
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={stopAndSend}
          className="oikko-btn-primary grid h-[44px] w-[44px] shrink-0 cursor-pointer place-items-center rounded-[16px] active:scale-95"
          title="Send voice note"
          aria-label="Send voice note"
        >
          <Send className="h-4.5 w-4.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={startRecording}
      disabled={disabled}
      className="grid h-[44px] w-[44px] shrink-0 cursor-pointer place-items-center rounded-[16px] bg-white/[0.08] text-[#eef3f6] transition hover:bg-white/[0.14] disabled:opacity-40"
      title="Record voice note"
      aria-label="Record voice note"
    >
      <Mic className="h-4.5 w-4.5" />
    </button>
  );
}

import { useRef, useState, type PointerEvent, type RefObject } from 'react';
import { VideoOff } from 'lucide-react';

interface DraggablePipViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  isVideoOff: boolean;
}

export default function DraggablePipView({ videoRef, isVideoOff }: DraggablePipViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef<[number, number] | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragOffsetRef.current = [e.clientX - rect.left, e.clientY - rect.top];
    el.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const offset = dragOffsetRef.current;
    const el = containerRef.current;
    if (!offset || !el) return;
    const left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, e.clientX - offset[0]));
    const top = Math.max(8, Math.min(window.innerHeight - el.offsetHeight - 8, e.clientY - offset[1]));
    setPos({ left, top });
  };

  const handlePointerUp = () => {
    dragOffsetRef.current = null;
    setDragging(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={
        pos
          ? { left: `${pos.left}px`, top: `${pos.top}px`, right: 'auto', bottom: 'auto' }
          : undefined
      }
      className={`fixed bottom-[calc(126px+env(safe-area-inset-bottom,0px))] right-4 z-30 h-[144px] w-[108px] touch-none select-none overflow-hidden rounded-[24px] border border-white/15 bg-[#10181e] shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:bottom-[140px] sm:right-7 sm:h-[200px] sm:w-[150px] ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`h-full w-full -scale-x-100 object-cover ${isVideoOff ? 'opacity-0' : 'opacity-100'}`}
      />
      {isVideoOff && (
        <div className="absolute inset-0 grid place-items-center bg-[#10181e] text-[#8895a1]">
          <VideoOff className="h-6 w-6" />
        </div>
      )}
      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
        You
      </span>
    </div>
  );
}

import { useMemo } from 'react';
import { Check } from 'lucide-react';

interface SafetyCodeGridProps {
  seed: string;
  peerFirstName: string;
  safetyNumber?: string | null;
}

const PALETTE = ['#3dffb5', '#5b9dff', '#a78bfa', '#ffb86b', '#ff6b7d', '#0e1a22'];

export default function SafetyCodeGrid({
  seed,
  peerFirstName,
  safetyNumber,
}: SafetyCodeGridProps) {
  const cells = useMemo(() => {
    let h = 0;
    const input = seed || 'oikko';
    for (let i = 0; i < input.length; i++) {
      h = (h * 31 + input.charCodeAt(i)) >>> 0;
    }
    const grid: string[] = [];
    for (let r = 0; r < 5; r++) {
      const row: string[] = [];
      for (let c = 0; c < 3; c++) {
        h = (Math.imul(h, 1103515245) + 12345) >>> 0;
        row.push(PALETTE[(h >>> 16) % PALETTE.length]);
      }
      grid.push(...row, row[1], row[0]);
    }
    return grid;
  }, [seed]);

  return (
    <div className="text-center">
      <div className="mx-auto mb-3 grid w-[150px] grid-cols-5 gap-1.5">
        {cells.map((color, idx) => (
          <span
            key={idx}
            className="aspect-square rounded-[6px]"
            style={{ background: color }}
          />
        ))}
      </div>
      <p className="text-[13px] leading-relaxed text-[#8895a1]">
        Compare this pattern on {peerFirstName}&rsquo;s device. If it matches, no one is listening.
      </p>
      {safetyNumber && (
        <p className="mt-2 break-all rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] tracking-wider text-[#8895a1]">
          {safetyNumber}
        </p>
      )}
      <div className="mt-3">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold text-[var(--ac)]"
          style={{ background: 'color-mix(in srgb, var(--ac) 10%, transparent)' }}
        >
          <Check className="h-3.5 w-3.5" />
          Verified
        </span>
      </div>
    </div>
  );
}

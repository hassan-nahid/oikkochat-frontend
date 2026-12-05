interface TypingIndicatorPillProps {
  label?: string;
}

export default function TypingIndicatorPill({ label }: TypingIndicatorPillProps) {
  return (
    <div className="animate-oikko-pop mt-1.5 inline-flex items-center gap-2.5 self-start rounded-[20px] border border-white/[0.08] bg-white/[0.06] px-4 py-3">
      <div className="flex items-center gap-1">
        <span className="animate-oikko-typing h-[7px] w-[7px] rounded-full bg-[#8895a1]" />
        <span
          className="animate-oikko-typing h-[7px] w-[7px] rounded-full bg-[#8895a1]"
          style={{ animationDelay: '0.15s' }}
        />
        <span
          className="animate-oikko-typing h-[7px] w-[7px] rounded-full bg-[#8895a1]"
          style={{ animationDelay: '0.3s' }}
        />
      </div>
      {label && <span className="text-xs font-medium text-[#8895a1]">{label}</span>}
    </div>
  );
}

interface EmojiQuickPickerProps {
  open: boolean;
  onSelect: (emoji: string) => void;
}

const EMOJIS = [
  '😀', '😂', '😍', '🔥', '👍', '🙏',
  '❤️', '🎉', '😎', '🤝', '😮', '😢',
  '👏', '💯', '🚀', '✨', '🥳', '🙌',
];

export default function EmojiQuickPicker({ open, onSelect }: EmojiQuickPickerProps) {
  if (!open) return null;

  return (
    <div className="animate-oikko-pop absolute bottom-[72px] right-12 z-20 grid grid-cols-6 gap-1 rounded-[20px] border border-white/[0.09] bg-[#121a21]/95 p-2 shadow-2xl backdrop-blur-xl">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-[21px] transition hover:scale-110 hover:bg-white/[0.1]"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

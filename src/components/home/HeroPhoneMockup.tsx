import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import UserAvatar from '../ui/UserAvatar';

interface DemoMsg {
  id: number;
  side: 'in' | 'me';
  target: string;
  displayed: string;
  decrypting: boolean;
}

const SCRIPT: Array<{ side: 'in' | 'me'; text: string }> = [
  { side: 'in', text: 'Are tonight’s builds ready for release?' },
  { side: 'me', text: 'All green. Keys and relay verified.' },
  { side: 'in', text: 'Ship it. Zero downtime.' },
  { side: 'me', text: 'Deployed and end-to-end locked.' },
];

const CIPHER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz23456789';

export default function HeroPhoneMockup() {
  const [messages, setMessages] = useState<DemoMsg[]>([
    {
      id: 0,
      side: SCRIPT[0].side,
      target: SCRIPT[0].text,
      displayed: SCRIPT[0].text,
      decrypting: false,
    },
  ]);

  useEffect(() => {
    let scriptIdx = 1;
    let nextId = 1;
    let decryptInterval: number | undefined;

    const pushNext = () => {
      const item = SCRIPT[scriptIdx % SCRIPT.length];
      scriptIdx += 1;
      const id = nextId++;

      if (item.side === 'in') {
        const msg: DemoMsg = {
          id,
          side: 'in',
          target: item.text,
          displayed: item.text.replace(/[^ ]/g, () => CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)]),
          decrypting: true,
        };
        setMessages((prev) => [...prev.slice(-3), msg]);

        let revealed = 0;
        if (decryptInterval) window.clearInterval(decryptInterval);
        decryptInterval = window.setInterval(() => {
          revealed += 2;
          const done = revealed >= item.text.length;
          const nextText = item.text
            .split('')
            .map((ch, idx) =>
              ch === ' ' || idx < revealed
                ? ch
                : CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)]
            )
            .join('');

          setMessages((prev) =>
            prev.map((m) =>
              m.id === id ? { ...m, displayed: done ? item.text : nextText, decrypting: !done } : m
            )
          );

          if (done && decryptInterval) {
            window.clearInterval(decryptInterval);
          }
        }, 28);
      } else {
        setMessages((prev) => [
          ...prev.slice(-3),
          { id, side: 'me', target: item.text, displayed: item.text, decrypting: false },
        ]);
      }
    };

    const timer = window.setInterval(pushNext, 2400);
    return () => {
      window.clearInterval(timer);
      if (decryptInterval) window.clearInterval(decryptInterval);
    };
  }, []);

  return (
    <div className="oikko-glass mx-auto w-full max-w-[380px] rounded-[38px] p-3.5 transition-transform duration-150 ease-out">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-2 pb-3.5 pt-2">
        <UserAvatar name="Tanvir Ahmed" className="h-11 w-11" textClassName="text-sm" isOnline />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-tight text-[#eef3f6]">Tanvir Ahmed</p>
          <p className="text-xs font-semibold text-[var(--ac)]">End-to-end encrypted</p>
        </div>
      </div>

      {/* Live Messages */}
      <div className="flex h-[296px] flex-col justify-end gap-2 overflow-hidden px-1 py-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`animate-oikko-pop max-w-[82%] px-3.5 py-2.5 text-sm leading-snug ${
              m.side === 'me'
                ? 'oikko-bubble-out self-end'
                : 'self-start rounded-[20px_20px_20px_6px] bg-white/[0.06] text-[#eef3f6]'
            }`}
          >
            <span className={m.decrypting ? 'oikko-cipher' : ''}>{m.displayed}</span>
          </div>
        ))}
      </div>

      {/* Composer Preview */}
      <div className="flex items-center gap-2.5 rounded-[18px] bg-white/[0.045] px-4 py-3 text-sm text-[#8895a1]">
        <Lock className="h-4 w-4 shrink-0 text-[var(--ac)]" />
        <span className="truncate">Write an encrypted message…</span>
      </div>
    </div>
  );
}

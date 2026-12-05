import type { MouseEvent } from 'react';
import { FileAudio, KeyRound, Smartphone } from 'lucide-react';

const STACK_AVATARS = [
  { initials: 'MJ', bg: 'linear-gradient(135deg,#ff9a8b,#ff5d8f)' },
  { initials: 'AK', bg: 'linear-gradient(135deg,#d9b38c,#a8714a)' },
  { initials: 'TA', bg: 'linear-gradient(135deg,#7cc4ff,#5b9dff)' },
  { initials: 'HN', bg: 'linear-gradient(135deg,#3dffb5,#19b98a)' },
  { initials: 'NJ', bg: 'linear-gradient(135deg,#b69cff,#7b5cff)' },
  { initials: 'RH', bg: 'linear-gradient(135deg,#ffd27a,#ff9a4a)' },
];

const EQ_BARS = Array.from({ length: 18 }, (_, i) => i);

export default function BentoFeaturesGrid() {
  const handleCardMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section className="mb-24 lg:mb-28">
      <h2 className="mb-3 text-[clamp(30px,4.4vw,56px)] font-extrabold leading-[1.03] tracking-[-0.045em] text-[#eef3f6]">
        Everything you need.
        <br />
        Nothing you don’t.
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-3.5 md:grid-cols-6">
        {/* Card 1: Groups */}
        <div
          onMouseMove={handleCardMove}
          className="oikko-card-spotlight relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-[28px] p-7 md:col-span-4 md:min-h-[230px]"
        >
          <div className="mb-8 flex items-center">
            {STACK_AVATARS.map((av) => (
              <span
                key={av.initials}
                className="-mr-2.5 grid h-10 w-10 place-items-center rounded-full border-[3px] border-[#0d141a] text-[13px] font-extrabold text-[#06130e]"
                style={{ background: av.bg }}
              >
                {av.initials}
              </span>
            ))}
          </div>
          <h3 className="mb-1.5 text-[22px] font-extrabold tracking-[-0.025em] text-[#eef3f6]">
            Groups that stay private
          </h3>
          <p className="max-w-[28em] text-[15px] text-[#8895a1]">
            Admin controls, replies, reactions, disappearing timers and shareable invite links.
            Every member gets their own wrapped key.
          </p>
        </div>

        {/* Card 2: HD Calls */}
        <div
          onMouseMove={handleCardMove}
          className="oikko-card-spotlight relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-[28px] p-7 md:col-span-2 md:min-h-[230px]"
        >
          <div className="mb-6 flex h-[60px] items-center gap-1">
            {EQ_BARS.map((idx) => (
              <span
                key={idx}
                className="animate-oikko-eq w-[5px] rounded-[3px]"
                style={{
                  background: 'linear-gradient(var(--ac), var(--ac2))',
                  animationDelay: `${(idx * 0.11).toFixed(2)}s`,
                }}
              />
            ))}
          </div>
          <h3 className="mb-1.5 text-[22px] font-extrabold tracking-[-0.025em] text-[#eef3f6]">
            HD calls
          </h3>
          <p className="text-[15px] text-[#8895a1]">
            Peer-to-peer 48kHz audio & video with Cloudflare global relay and screen sharing.
          </p>
        </div>

        {/* Card 3: Voice notes & files */}
        <div
          onMouseMove={handleCardMove}
          className="oikko-card-spotlight relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-[28px] p-7 md:col-span-2"
        >
          <div className="mb-6 grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] text-[var(--ac)]">
            <FileAudio className="h-5 w-5" />
          </div>
          <h3 className="mb-1.5 text-[22px] font-extrabold tracking-[-0.025em] text-[#eef3f6]">
            Voice notes and files
          </h3>
          <p className="text-[15px] text-[#8895a1]">
            Record crisp voice notes or drop in photos, PDFs and videos with instant preview.
          </p>
        </div>

        {/* Card 4: PIN backup */}
        <div
          onMouseMove={handleCardMove}
          className="oikko-card-spotlight relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-[28px] p-7 md:col-span-2"
        >
          <div className="mb-6 grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] text-[var(--ac2)]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h3 className="mb-1.5 text-[22px] font-extrabold tracking-[-0.025em] text-[#eef3f6]">
            PIN backup
          </h3>
          <p className="text-[15px] text-[#8895a1]">
            Restore your encrypted chat history on a new device using your zero-knowledge PIN.
          </p>
        </div>

        {/* Card 5: Works everywhere */}
        <div
          onMouseMove={handleCardMove}
          className="oikko-card-spotlight relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-[28px] p-7 md:col-span-2"
        >
          <div className="mb-6 grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] text-[var(--vi)]">
            <Smartphone className="h-5 w-5" />
          </div>
          <h3 className="mb-1.5 text-[22px] font-extrabold tracking-[-0.025em] text-[#eef3f6]">
            Works everywhere
          </h3>
          <p className="text-[15px] text-[#8895a1]">
            Install as a native-feel PWA. Syncs seamlessly across your desktop and phone.
          </p>
        </div>
      </div>
    </section>
  );
}

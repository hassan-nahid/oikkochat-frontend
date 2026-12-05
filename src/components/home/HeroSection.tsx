import { useRef, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { ArrowRight, KeyRound, Lock, ShieldCheck, Video } from 'lucide-react';
import HeroPhoneMockup from './HeroPhoneMockup';

interface HeroSectionProps {
  isAuthenticated: boolean;
}

export default function HeroSection({ isAuthenticated }: HeroSectionProps) {
  const phoneWrapRef = useRef<HTMLDivElement>(null);

  const handleStageMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = phoneWrapRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `rotateY(${(x * 14).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg)`;
  };

  const handleStageLeave = () => {
    if (phoneWrapRef.current) {
      phoneWrapRef.current.style.transform = '';
    }
  };

  return (
    <section className="grid grid-cols-1 items-center gap-10 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-16">
      {/* Left Copy */}
      <div>
        <h1 className="mb-6 text-[clamp(40px,6.4vw,84px)] font-extrabold leading-[0.96] tracking-[-0.05em] text-[#eef3f6]">
          Messages that stay <span className="oikko-gradient-text">only yours.</span>
        </h1>
        <p className="mb-8 max-w-[30em] text-base leading-relaxed text-[#8895a1] sm:text-[19px]">
          Chat, call and send voice notes. Everything is locked on your device before it leaves,
          so nobody in between can read it. Not even us.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            to={isAuthenticated ? '/chat' : '/register'}
            className="oikko-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[15px]"
          >
            <span>{isAuthenticated ? 'Open chats' : 'Start chatting'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#encryption-proof"
            className="oikko-btn-ghost inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[15px]"
          >
            <Lock className="h-4 w-4 text-[var(--ac)]" />
            <span>Test encryption live</span>
          </a>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.025] px-3.5 py-1.5 text-[13px] text-[#8895a1]">
            <Lock className="h-3.5 w-3.5 text-[var(--ac)]" />
            AES-256 encryption
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.025] px-3.5 py-1.5 text-[13px] text-[#8895a1]">
            <Video className="h-3.5 w-3.5 text-[var(--ac)]" />
            HD peer-to-peer calls
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.025] px-3.5 py-1.5 text-[13px] text-[#8895a1]">
            <KeyRound className="h-3.5 w-3.5 text-[var(--ac)]" />
            Keys stay on your device
          </span>
        </div>
      </div>

      {/* Right Interactive 3D Stage */}
      <div
        onMouseMove={handleStageMove}
        onMouseLeave={handleStageLeave}
        className="relative"
        style={{ perspective: '1200px' }}
      >
        {/* Floating HD Call Pill */}
        <div className="oikko-glass animate-oikko-bob absolute -right-1.5 top-7 z-20 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] sm:flex">
          <span className="animate-oikko-pulse h-2.5 w-2.5 rounded-full bg-[var(--ac)]" />
          <div>
            <b className="block leading-tight text-[#eef3f6]">HD call</b>
            <small className="text-[#8895a1]">04:18 · encrypted</small>
          </div>
        </div>

        <div
          ref={phoneWrapRef}
          className="transition-transform duration-150 ease-out"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <HeroPhoneMockup />
        </div>

        {/* Floating Zero-Knowledge Pill */}
        <div
          className="oikko-glass animate-oikko-bob absolute -left-2.5 bottom-16 z-20 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] sm:flex"
          style={{ animationDelay: '-2.5s' }}
        >
          <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--ac)]" />
          <div>
            <b className="block leading-tight text-[#eef3f6]">Zero-knowledge</b>
            <small className="text-[#8895a1]">We can’t read your chats</small>
          </div>
        </div>
      </div>
    </section>
  );
}

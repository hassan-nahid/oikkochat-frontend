import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

interface FinalCtaSectionProps {
  isAuthenticated: boolean;
}

export default function FinalCtaSection({ isAuthenticated }: FinalCtaSectionProps) {
  return (
    <section
      className="mb-14 rounded-[36px] border border-white/[0.08] px-5 py-16 text-center backdrop-blur-2xl sm:py-20"
      style={{
        background:
          'radial-gradient(60% 120% at 50% 0%, color-mix(in srgb, var(--ac) 16%, transparent), transparent), var(--gl)',
      }}
    >
      <h2 className="mb-3 text-[clamp(30px,4.4vw,54px)] font-extrabold leading-[1.03] tracking-[-0.045em] text-[#eef3f6]">
        Move your chats to Oikko.me
      </h2>
      <p className="mx-auto mb-7 max-w-[28em] text-base text-[#8895a1] sm:text-[18px]">
        Create an account in under 30 seconds. End-to-end encrypted from your very first message.
      </p>
      <Link
        to={isAuthenticated ? '/chat' : '/register'}
        className="oikko-btn-primary inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-[15px]"
      >
        <span>{isAuthenticated ? 'Go to chats' : 'Create free account'}</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </section>
  );
}

import { Link } from 'react-router';
import { Lock } from 'lucide-react';
import BrandLogo from './ui/BrandLogo';

export default function Footer() {
  return (
    <footer className="relative z-10 mx-auto w-full max-w-[1180px] px-4 pb-10 pt-6 text-[13px] text-[#8895a1] sm:px-6">
      <div className="flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <BrandLogo size="sm" />
          <span className="hidden text-white/15 sm:inline">•</span>
          <span>&copy; {new Date().getFullYear()} Oikko.me</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ac)]">
            <Lock className="h-3 w-3" />
            ECDH P-256 · AES-256-GCM
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link to="/chat" className="transition hover:text-[#eef3f6]">
            Open chats
          </Link>
          <Link to="/login" className="transition hover:text-[#eef3f6]">
            Sign in
          </Link>
          <Link to="/register" className="transition hover:text-[#eef3f6]">
            Create account
          </Link>
          <span className="hidden text-[#8895a1]/80 md:inline">
            Built for private, real-time conversation.
          </span>
        </div>
      </div>
    </footer>
  );
}

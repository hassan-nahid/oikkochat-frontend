import { Link } from 'react-router';
import { Lock, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.07] bg-[#090C11] text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
                O
              </div>
              <span className="text-base font-bold tracking-tight text-zinc-100">
                Oikko<span className="text-emerald-500">.me</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-zinc-400">
              End-to-end encrypted direct & group messaging, voice notes, and HD WebRTC calls
              engineered for speed and privacy.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1 text-[11px] text-emerald-400">
              <Lock className="h-3 w-3" />
              <span>ECDH P-256 + AES-256-GCM</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Product
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/chat" className="transition hover:text-zinc-100">
                  Web App
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-zinc-100">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-zinc-100">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Connect
            </h4>
            <div className="mt-3 flex items-center gap-3">
              <a
                href="mailto:support@oikko.me"
                className="rounded-lg border border-white/[0.07] p-2 text-zinc-400 transition hover:border-white/20 hover:text-white"
                aria-label="Email"
              >
                <Mail className="h-4 w-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-white/[0.07] p-2 text-zinc-400 transition hover:border-white/20 hover:text-white"
                aria-label="GitHub"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                  <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/[0.06] pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Oikko.me. All rights reserved.</p>
          <p>Built for zero-knowledge realtime communication.</p>
        </div>
      </div>
    </footer>
  );
}

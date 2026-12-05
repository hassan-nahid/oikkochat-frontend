import { Link } from 'react-router';
import { LogOut, Menu, MessageSquare, X } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { logout } from '../store/slices/authSlice';
import UserAvatar from './ui/UserAvatar';
import BrandLogo from './ui/BrandLogo';

export default function Navbar() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    setMobileMenuOpen(false);
  };

  return (
    <header className="relative z-40 mx-auto w-full max-w-[1180px] px-4 pt-3 sm:px-6 sm:pt-4">
      <nav className="oikko-glass flex items-center justify-between rounded-[20px] py-2.5 pl-4 pr-3">
        <Link to="/" className="transition-opacity hover:opacity-90">
          <BrandLogo />
        </Link>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.04] py-1 pl-1.5 pr-3">
                <UserAvatar
                  src={user?.picture}
                  name={user?.name}
                  className="h-7 w-7"
                  textClassName="text-[11px]"
                />
                <span className="max-w-[140px] truncate text-xs font-semibold text-[#eef3f6]">
                  {user?.name}
                </span>
              </div>
              <Link
                to="/chat"
                className="oikko-btn-primary inline-flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-sm"
              >
                <MessageSquare className="h-4 w-4" />
                Open chats
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#ff6b7d]"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-[14px] px-4 py-2.5 text-sm font-bold text-[#8895a1] transition hover:bg-white/[0.06] hover:text-[#eef3f6]"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="oikko-btn-primary inline-flex items-center gap-2 rounded-[14px] px-5 py-2.5 text-sm"
              >
                Open chats
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#eef3f6] transition hover:bg-white/[0.08] md:hidden"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="oikko-glass-strong mt-2 overflow-hidden rounded-[22px] p-3 md:hidden"
          >
            <div className="space-y-2">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.04] px-3 py-2.5">
                    <UserAvatar
                      src={user?.picture}
                      name={user?.name}
                      className="h-9 w-9"
                      textClassName="text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#eef3f6]">{user?.name}</p>
                      <p className="truncate text-xs text-[#8895a1]">@{user?.username}</p>
                    </div>
                  </div>
                  <Link
                    to="/chat"
                    onClick={() => setMobileMenuOpen(false)}
                    className="oikko-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Open chats
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="oikko-btn-ghost flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm text-[#ff6b7d]"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="oikko-btn-ghost block w-full rounded-2xl px-4 py-3 text-center text-sm"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="oikko-btn-primary block w-full rounded-2xl px-4 py-3 text-center text-sm"
                  >
                    Create free account
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

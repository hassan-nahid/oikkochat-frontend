import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Loader2, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { login, clearError } from '../store/slices/authSlice';
import { API_BASE_URL } from '../config/api';
import BrandLogo from '../components/ui/BrandLogo';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export default function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const initialMessage = (location.state as { message?: string } | null)?.message || '';
  const oauthError = new URLSearchParams(location.search).get('error') || '';
  const [successMessage, setSuccessMessage] = useState(initialMessage);
  const { loading, error } = useAppSelector((state) => state.auth);
  const apiBaseUrl = API_BASE_URL;

  const handleGoogleLogin = async () => {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({ url: `${apiBaseUrl}/auth/google?redirect=chat&platform=app` });
      return;
    }
    window.location.replace(`${apiBaseUrl}/auth/google?redirect=chat`);
  };

  useEffect(() => {
    if (!successMessage) return;
    const timer = window.setTimeout(() => setSuccessMessage(''), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) dispatch(clearError());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(login(formData));

    if (login.fulfilled.match(result)) {
      toast.success('Signed in successfully');
      navigate('/chat');
    } else if (login.rejected.match(result)) {
      const errorMessage = result.payload as string;
      toast.error(errorMessage || 'Login failed');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[440px]"
      >
        <div className="oikko-glass rounded-[30px] p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <BrandLogo compact size="lg" />
            <h1 className="mt-4 text-[26px] font-extrabold tracking-[-0.03em] text-[#eef3f6]">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-[#8895a1]">
              Sign in to your encrypted Oikko.me workspace
            </p>
          </div>

          {successMessage && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[var(--ac)]/30 bg-[var(--ac)]/10 px-4 py-3 text-xs font-medium text-[var(--ac)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {(error || oauthError) && (
            <div className="mt-5 rounded-2xl border border-[#ff6b7d]/30 bg-[#ff6b7d]/10 px-4 py-3 text-xs font-medium text-[#ff6b7d]">
              {error || oauthError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-bold text-[#8895a1]">
                Email Address
              </label>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.09] bg-white/[0.045] px-3.5 focus-within:border-[var(--ac)]/45">
                <Mail className="h-4 w-4 shrink-0 text-[#8895a1]" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1]/70 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-bold text-[#8895a1]">
                Password
              </label>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.09] bg-white/[0.045] px-3.5 focus-within:border-[var(--ac)]/45">
                <Lock className="h-4 w-4 shrink-0 text-[#8895a1]" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1]/70 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="oikko-btn-primary mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8895a1]">
              or
            </span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="oikko-btn-ghost flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl py-3 text-sm"
          >
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#8895a1]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--ac)]" />
            <span>Protected by Web Crypto E2EE</span>
          </div>

          <p className="mt-5 border-t border-white/[0.08] pt-5 text-center text-xs text-[#8895a1]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-bold text-[var(--ac)] hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

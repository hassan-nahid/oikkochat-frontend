import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, User, AtSign, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { register, clearError } from '../store/slices/authSlice';
import { API_BASE_URL } from '../config/api';
import BrandLogo from '../components/ui/BrandLogo';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAppSelector((state) => state.auth);
  const apiBaseUrl = API_BASE_URL;

  const handleGoogleSignup = async () => {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({ url: `${apiBaseUrl}/auth/google?redirect=chat&platform=app` });
      return;
    }
    window.location.replace(`${apiBaseUrl}/auth/google?redirect=chat`);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) dispatch(clearError());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    const registerData = {
      name: formData.name.trim(),
      username: formData.username.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
    };
    const result = await dispatch(register(registerData));

    if (register.fulfilled.match(result)) {
      toast.success('Account created! Sign in to continue.');
      navigate('/login', {
        replace: true,
        state: { message: 'Account created successfully! Sign in with your email and password.' },
      });
    } else if (register.rejected.match(result)) {
      const errorMessage = result.payload as string;
      toast.error(errorMessage || 'Registration failed');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[460px]"
      >
        <div className="oikko-glass rounded-[30px] p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <BrandLogo compact size="lg" />
            <h1 className="mt-4 text-[26px] font-extrabold tracking-[-0.03em] text-[#eef3f6]">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[#8895a1]">
              Start encrypted direct & group chats in seconds
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-[#ff6b7d]/30 bg-[#ff6b7d]/10 px-4 py-3 text-xs font-medium text-[#ff6b7d]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="name" className="block text-xs font-bold text-[#8895a1]">
                  Full Name
                </label>
                <div className="flex items-center gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.045] px-3 focus-within:border-[var(--ac)]/45">
                  <User className="h-4 w-4 shrink-0 text-[#8895a1]" />
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className="w-full min-w-0 bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1]/70 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="username" className="block text-xs font-bold text-[#8895a1]">
                  Username
                </label>
                <div className="flex items-center gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.045] px-3 focus-within:border-[var(--ac)]/45">
                  <AtSign className="h-4 w-4 shrink-0 text-[#8895a1]" />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="johndoe"
                    className="w-full min-w-0 bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1]/70 outline-none"
                  />
                </div>
              </div>
            </div>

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
                  minLength={8}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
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

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="block text-xs font-bold text-[#8895a1]">
                Confirm Password
              </label>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.09] bg-white/[0.045] px-3.5 focus-within:border-[var(--ac)]/45">
                <Lock className="h-4 w-4 shrink-0 text-[#8895a1]" />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="w-full bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1]/70 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                  <span>Creating account…</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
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
            onClick={handleGoogleSignup}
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
            <span>Your encryption keys are generated locally</span>
          </div>

          <p className="mt-5 border-t border-white/[0.08] pt-5 text-center text-xs text-[#8895a1]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[var(--ac)] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

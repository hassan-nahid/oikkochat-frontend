import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { motion } from 'framer-motion';
import { Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../config/api';

export default function VerifyEmail() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [countdown, setCountdown] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  const { email, name } = (location.state as { email?: string; name?: string } | null) || {};

  useEffect(() => {
    if (!email) {
      navigate('/register');
    }
  }, [email, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    const digit = value.slice(-1);
    if (!/^\d*$/.test(digit)) return;

    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setError('');

    if (digit && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = [...otp];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtp(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpValue = otp.join('');
    if (otpValue.length !== 6) {
      setError('Enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/otp/verify', { email, otp: otpValue });
      setSuccess('Email verified! Redirecting to login…');
      toast.success('Email verified');
      window.setTimeout(() => {
        navigate('/login', { state: { message: 'Email verified! You can now sign in.' } });
      }, 1200);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      const msg = apiErr.response?.data?.message || 'Invalid or expired code';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || countdown > 0) return;
    setResendLoading(true);
    try {
      await api.post('/otp/send', { email, name });
      toast.success('Verification code resent');
      setCountdown(60);
    } catch {
      toast.error('Failed to resend code');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="oikko-glass w-full max-w-[440px] rounded-[30px] p-8"
      >
        <div className="text-center">
          <div
            className="mx-auto grid h-12 w-12 place-items-center rounded-2xl text-[var(--ac)]"
            style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-[#eef3f6]">
            Verify your email
          </h1>
          <p className="mt-1.5 text-sm text-[#8895a1]">
            We sent a 6-digit code to <span className="font-semibold text-[#eef3f6]">{email}</span>
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-[#ff6b7d]/30 bg-[#ff6b7d]/10 px-4 py-3 text-center text-xs font-medium text-[#ff6b7d]">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 rounded-2xl border border-[var(--ac)]/30 bg-[var(--ac)]/10 px-4 py-3 text-center text-xs font-medium text-[var(--ac)]">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="flex justify-center gap-2.5" onPaste={handlePaste}>
            {otp.map((digit, idx) => (
              <input
                key={idx}
                id={`otp-${idx}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-12 w-11 rounded-2xl border border-white/[0.12] bg-white/[0.05] text-center text-lg font-extrabold text-[#eef3f6] outline-none transition focus:border-[var(--ac)] tabular-nums"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="oikko-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying…</span>
              </>
            ) : (
              <span>Verify Email</span>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#8895a1]">
          Didn&apos;t receive the code?{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={resendLoading || countdown > 0}
            className="cursor-pointer font-bold text-[var(--ac)] hover:underline disabled:opacity-50"
          >
            {countdown > 0 ? `Resend in ${countdown}s` : resendLoading ? 'Sending…' : 'Resend'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

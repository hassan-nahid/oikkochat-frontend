import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch } from '../hooks/useRedux';
import { getMe, setUser } from '../store/slices/authSlice';
import { initializeSocket } from '../config/socket';

export default function GoogleAuthCallback() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const hasHandledRef = useRef(false);

  useEffect(() => {
    if (hasHandledRef.current) return;
    hasHandledRef.current = true;

    const completeGoogleAuth = async () => {
      try {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const searchParams = new URLSearchParams(window.location.search);

        const accessToken =
          hashParams.get('accessToken') ||
          searchParams.get('accessToken') ||
          localStorage.getItem('accessToken');
        const refreshToken =
          hashParams.get('refreshToken') ||
          searchParams.get('refreshToken') ||
          localStorage.getItem('refreshToken');
        const redirectTarget =
          hashParams.get('redirect') || searchParams.get('redirect') || 'chat';
        const errorParam = searchParams.get('error') || hashParams.get('error');

        if (errorParam || !accessToken) {
          toast.error(errorParam || 'Google sign-in failed. Please try again.');
          navigate('/login', { replace: true });
          return;
        }

        localStorage.setItem('accessToken', accessToken);
        if (refreshToken) {
          localStorage.setItem('refreshToken', refreshToken);
        }

        const result = await dispatch(getMe());

        if (getMe.fulfilled.match(result) && result.payload) {
          localStorage.setItem('user', JSON.stringify(result.payload));
          dispatch(setUser(result.payload));

          const socket = initializeSocket(accessToken);
          if (!socket.connected) {
            socket.connect();
          }

          window.history.replaceState(null, '', '/auth/google/callback');
          toast.success('Signed in with Google');
          const safePath = redirectTarget.startsWith('/') ? redirectTarget : `/${redirectTarget}`;
          navigate(safePath, { replace: true });
        } else {
          localStorage.removeItem('accessToken');
          toast.error('Failed to load your Google profile. Please try again.');
          navigate('/login', { replace: true });
        }
      } catch {
        localStorage.removeItem('accessToken');
        toast.error('Google sign-in failed');
        navigate('/login', { replace: true });
      }
    };

    completeGoogleAuth();
  }, [dispatch, navigate]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-[#0B0E14] px-4 text-zinc-100">
      <div className="flex flex-col items-center rounded-2xl border border-white/[0.09] bg-[#131720] px-8 py-10 text-center shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-white">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          <span>Completing Google sign-in...</span>
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">
          Securing your session and encryption keys
        </p>
      </div>
    </div>
  );
}

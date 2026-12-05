/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate, useRouteError } from 'react-router';
import { Capacitor } from '@capacitor/core';
import MainLayout from '@/layouts/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import GuestRoute from '@/components/GuestRoute';

const CHUNK_RELOAD_KEY = 'oikko_chunk_reload_at';

/**
 * Wraps React.lazy so stale-chunk errors after a new Vercel deployment
 * automatically reload the page once to fetch fresh assets instead of crashing.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isChunkError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('ChunkLoadError');

      if (isChunkError && typeof window !== 'undefined') {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
        if (Date.now() - lastReload > 10_000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
          return new Promise<never>(() => undefined);
        }
      }
      throw err;
    }
  });
}

const Home = lazyWithRetry(() => import('@/pages/Home'));
const Login = lazyWithRetry(() => import('@/pages/Login'));
const Register = lazyWithRetry(() => import('@/pages/Register'));
const VerifyEmail = lazyWithRetry(() => import('@/pages/VerifyEmail'));
const GoogleAuthCallback = lazyWithRetry(() => import('@/pages/GoogleAuthCallback'));
const JoinInvite = lazyWithRetry(() => import('@/pages/JoinInvite'));
const Chat = lazyWithRetry(() => import('@/pages/Chat'));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center bg-[#05070a]">
    <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-[var(--ac)]" />
  </div>
);

function RouteErrorFallback() {
  const error = useRouteError() as Error | null;
  const isChunkError = Boolean(
    error?.message?.includes('Failed to fetch dynamically imported module') ||
      error?.message?.includes('ChunkLoadError')
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#05070a] px-4 text-[#eef3f6]">
      <div className="oikko-glass max-w-sm rounded-[28px] p-7 text-center">
        <h2 className="text-lg font-extrabold tracking-tight">
          {isChunkError ? 'App updated!' : 'Something went wrong'}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#8895a1]">
          {isChunkError
            ? 'A new version of Oikko.me is live. Tap below to refresh.'
            : 'Please reload the app to continue.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="oikko-btn-primary mt-5 w-full cursor-pointer rounded-2xl py-3 text-sm"
        >
          Reload Oikko.me
        </button>
      </div>
    </div>
  );
}

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<PageLoader />}>{element}</Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: '/',
        element: (
          <GuestRoute>
            {Capacitor.isNativePlatform() ? <Navigate to="/login" replace /> : withSuspense(<Home />)}
          </GuestRoute>
        ),
      },
      {
        path: '/login',
        element: <GuestRoute>{withSuspense(<Login />)}</GuestRoute>,
      },
      {
        path: '/register',
        element: <GuestRoute>{withSuspense(<Register />)}</GuestRoute>,
      },
      {
        path: '/verify-email',
        element: <GuestRoute>{withSuspense(<VerifyEmail />)}</GuestRoute>,
      },
      {
        path: '/auth/google/callback',
        element: withSuspense(<GoogleAuthCallback />),
      },
      {
        path: '/join/:inviteCode',
        element: withSuspense(<JoinInvite mode="group" />),
      },
      {
        path: '/u/:username',
        element: withSuspense(<JoinInvite mode="profile" />),
      },
      {
        path: '/chat',
        element: <ProtectedRoute>{withSuspense(<Chat />)}</ProtectedRoute>,
      },
    ],
  },
]);

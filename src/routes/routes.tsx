/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { Capacitor } from '@capacitor/core';
import MainLayout from '@/layouts/MainLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import GuestRoute from '@/components/GuestRoute';

const Home = lazy(() => import('@/pages/Home'));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const VerifyEmail = lazy(() => import('@/pages/VerifyEmail'));
const GoogleAuthCallback = lazy(() => import('@/pages/GoogleAuthCallback'));
const JoinInvite = lazy(() => import('@/pages/JoinInvite'));
const Chat = lazy(() => import('@/pages/Chat'));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center bg-[#05070a]">
    <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-[var(--ac)]" />
  </div>
);

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<PageLoader />}>{element}</Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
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

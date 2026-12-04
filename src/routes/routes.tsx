/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router";
import MainLayout from "@/layouts/MainLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

const Home = lazy(() => import("@/pages/Home"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const VerifyEmail = lazy(() => import("@/pages/VerifyEmail"));
const GoogleAuthCallback = lazy(() => import("@/pages/GoogleAuthCallback"));
const JoinInvite = lazy(() => import("@/pages/JoinInvite"));
const Chat = lazy(() => import("@/pages/Chat"));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center bg-[#0B0E14]">
    <div className="h-7 w-7 animate-spin rounded-full border-2 border-zinc-800 border-t-emerald-500" />
  </div>
);

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<PageLoader />}>{element}</Suspense>
);

export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      {
        path: "/",
        element: withSuspense(<Home />),
      },
      {
        path: "/login",
        element: withSuspense(<Login />),
      },
      {
        path: "/register",
        element: withSuspense(<Register />),
      },
      {
        path: "/verify-email",
        element: withSuspense(<VerifyEmail />),
      },
      {
        path: "/auth/google/callback",
        element: withSuspense(<GoogleAuthCallback />),
      },
      {
        path: "/join/:inviteCode",
        element: withSuspense(<JoinInvite mode="group" />),
      },
      {
        path: "/u/:username",
        element: withSuspense(<JoinInvite mode="profile" />),
      },
      {
        path: "/chat",
        element: (
          <ProtectedRoute>
            {withSuspense(<Chat />)}
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

import { Navigate } from 'react-router';
import { useAppSelector } from '../hooks/useRedux';

interface GuestRouteProps {
  children: React.ReactNode;
}

/**
 * Prevents authenticated users from accessing guest-only pages (/, /login, /register, /verify-email).
 * Automatically redirects straight into /chat — essential for PWA and Capacitor mobile apps.
 */
export default function GuestRoute({ children }: GuestRouteProps) {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const hasStoredSession = Boolean(
    localStorage.getItem('accessToken') || localStorage.getItem('refreshToken')
  );

  if (isAuthenticated || hasStoredSession) {
    return <Navigate to="/chat" replace />;
  }

  return <>{children}</>;
}

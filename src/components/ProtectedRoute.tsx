import { Navigate } from 'react-router';
import { useAppSelector } from '../hooks/useRedux';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const hasStoredSession = Boolean(
    localStorage.getItem('accessToken') || localStorage.getItem('refreshToken')
  );

  if (!isAuthenticated && !hasStoredSession) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

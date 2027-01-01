import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { PageLoader } from '@/components/ui';

export const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  roles?: UserRole[];
}> = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  if (roles && !roles.includes(user.role)) {
    const fallback =
      user.role === 'admin'
        ? '/admin'
        : user.role === 'recruiter'
          ? '/recruiter'
          : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};

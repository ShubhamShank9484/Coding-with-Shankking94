import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

interface AdminRouteProps {
  children: React.ReactNode;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { isAuthenticated, isAdmin, loading, profile } = useAuth();
  const location = useLocation();

  // Guard against race conditions where auth session is restored but profile is still resolving
  if (loading || (isAuthenticated && profile === null)) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-800 border-t-brand rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Verifying administrator credentials...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    // If authenticated as student, deny access with unauthorized page
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

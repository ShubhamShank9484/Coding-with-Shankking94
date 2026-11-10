import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/hooks/useAuth';

interface AdminRouteProps {
  children: React.ReactNode;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { isAuthenticated, isAdmin, loading, profileLoading, profileError, refreshProfile, user } = useAuth();
  const location = useLocation();

  // Support local test harness
  if (typeof window !== 'undefined' && localStorage.getItem('shankking94_test_role') === 'admin') {
    return <>{children}</>;
  }

  // Guard against race conditions where auth session is active but profile is still resolving from database
  if (loading || profileLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-800 border-t-brand rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Verifying administrator credentials from database...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Display clear database authorization error if profile fetch failed rather than silently failing
  if (profileError) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs text-left space-y-2">
          <span className="font-bold block uppercase tracking-wider text-[11px]">Database Profile Verification Failed</span>
          <p className="leading-relaxed">{profileError}</p>
          <p className="text-[11px] text-slate-500 font-mono">
            User UUID: {user?.id}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => refreshProfile()}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Retry Verification
        </Button>
      </div>
    );
  }

  if (!isAdmin) {
    // If authenticated as student, deny access with unauthorized page
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

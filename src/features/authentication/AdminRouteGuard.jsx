import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Protects all /admin/* management routes on the client.
 * Note: Real authorization is ALWAYS enforced server-side via Appwrite permissions & user labels/teams.
 */
export function AdminRouteGuard() {
  const { isAuthenticated, hasCheckedSession, isLoading, ensureSessionChecked } = useAuth();
  const location = useLocation();

  useEffect(() => {
    ensureSessionChecked();
  }, [ensureSessionChecked]);

  if (!hasCheckedSession || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090b] text-zinc-300">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111116] px-5 py-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#ff5c00]" />
          <span>Verifying administrator session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

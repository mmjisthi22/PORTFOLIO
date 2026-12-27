import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { authService } from '@/services/appwrite/authService';
import { isAppwriteConfigured } from '@/services/appwrite/config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const pendingCheckRef = useRef(null);

  const verifySession = useCallback(async () => {
    if (pendingCheckRef.current) {
      return pendingCheckRef.current;
    }

    setIsLoading(true);
    const task = (async () => {
      try {
        const current = await authService.getCurrentAdmin();
        setAdmin(current);
        return current;
      } catch {
        setAdmin(null);
        return null;
      } finally {
        setHasCheckedSession(true);
        setIsLoading(false);
        pendingCheckRef.current = null;
      }
    })();

    pendingCheckRef.current = task;
    return task;
  }, []);

  const ensureSessionChecked = useCallback(() => {
    if (!hasCheckedSession && !pendingCheckRef.current) {
      return verifySession();
    }
    return Promise.resolve(admin);
  }, [hasCheckedSession, verifySession, admin]);

  const login = useCallback(async (email, password) => {
    const user = await authService.login(email, password);
    setAdmin(user);
    setHasCheckedSession(true);
    return user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setAdmin(null);
    setHasCheckedSession(true);
  }, []);

  const value = useMemo(
    () => ({
      admin,
      isAuthenticated: Boolean(admin),
      hasCheckedSession,
      isLoading,
      isConfigured: isAppwriteConfigured(),
      login,
      logout,
      verifySession,
      ensureSessionChecked,
    }),
    [admin, hasCheckedSession, isLoading, login, logout, verifySession, ensureSessionChecked],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/services/appwrite/authService';
import { SeoHead } from '@/components/common/SeoHead';
import { PageEntrance } from '@/components/animations/PageTransition';
import {
  adminLoginSchema,
  passwordRecoveryRequestSchema,
  passwordRecoveryCompleteSchema,
} from '@/utils/validation';
import { getSafeErrorMessage } from '@/utils/security';

export default function AdminLoginPage() {
  const { isAuthenticated, isConfigured, login, ensureSessionChecked } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (isConfigured) {
      ensureSessionChecked();
    }
  }, [isConfigured, ensureSessionChecked]);

  const initialMode = searchParams.get('mode') === 'reset' && searchParams.get('userId') && searchParams.get('secret')
    ? 'reset'
    : 'login';

  const [mode, setMode] = useState(initialMode); // 'login' | 'forgot' | 'reset'
  const [authError, setAuthError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const loginForm = useForm({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const forgotForm = useForm({
    resolver: zodResolver(passwordRecoveryRequestSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm({
    resolver: zodResolver(passwordRecoveryCompleteSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (isAuthenticated) {
    const target = location.state?.from || '/admin/dashboard';
    return <Navigate to={target} replace />;
  }

  const onLogin = async (values) => {
    setAuthError('');
    try {
      await login(values.email, values.password);
      toast.success('Welcome back to the Admin Console');
      navigate(location.state?.from || '/admin/dashboard', { replace: true });
    } catch (err) {
      const msg = getSafeErrorMessage(err, 'Invalid credentials or insufficient permissions.');
      setAuthError(msg);
      toast.error(msg);
    }
  };

  const onRequestRecovery = async (values) => {
    setAuthError('');
    setStatusMessage('');
    try {
      await authService.requestPasswordRecovery(values.email);
      setStatusMessage(
        'If an administrator account matches that email, a password recovery link has been dispatched.',
      );
      toast.success('Recovery instructions sent');
    } catch (err) {
      const msg = getSafeErrorMessage(err, 'Unable to initiate password recovery.');
      setAuthError(msg);
    }
  };

  const onCompleteRecovery = async (values) => {
    setAuthError('');
    const userId = searchParams.get('userId');
    const secret = searchParams.get('secret');
    try {
      await authService.completePasswordRecovery(userId, secret, values.password);
      toast.success('Password updated successfully. Please sign in.');
      setMode('login');
      navigate('/admin/login', { replace: true });
    } catch (err) {
      setAuthError(getSafeErrorMessage(err, 'Recovery token is invalid or expired.'));
    }
  };

  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-[#09090b] px-4 py-10 sm:py-12">
      <SeoHead overrides={{ title: 'Administrator Login | MJ Portfolio', noIndex: true }} />

      <PageEntrance className="w-full max-w-md">
        <div data-page-enter>
          <Link
            to="/"
            className="group mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-[#ff5c00]"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            Back to Public Portfolio
          </Link>
        </div>

        <div data-page-enter className="editorial-frame editorial-frame-glow p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ff5c00]/15 text-[#ff5c00]">
              {mode === 'login' ? <Lock className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-white">
                {mode === 'login'
                  ? 'Administrator Sign In'
                  : mode === 'forgot'
                    ? 'Password Recovery'
                    : 'Set New Password'}
              </h1>
              <p className="text-xs text-zinc-400">Protected by Appwrite Authentication &amp; Role Checks</p>
            </div>
          </div>

          {!isConfigured && (
            <div className="mt-5 rounded-xl border border-[#ff5c00]/40 bg-[#ff5c00]/10 p-3.5 text-xs text-zinc-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff5c00]" />
                <div>
                  <p className="font-semibold text-white">Appwrite Environment Not Configured</p>
                  <p className="mt-1 leading-relaxed text-zinc-300">
                    Copy <code className="text-[#ff8a47]">.env.example</code> to{' '}
                    <code className="text-[#ff8a47]">.env</code>, configure your Appwrite Project ID and Endpoint, and
                    provision your admin account in Appwrite Console.
                  </p>
                </div>
              </div>
            </div>
          )}

          {authError && (
            <div role="alert" className="mt-5 rounded-xl border border-red-500/35 bg-red-950/40 px-4 py-3 text-xs text-red-200">
              {authError}
            </div>
          )}

          {statusMessage && (
            <div role="status" className="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
              {statusMessage}
            </div>
          )}

          {/* MODE 1: ADMIN LOGIN */}
          {mode === 'login' && (
            <form onSubmit={loginForm.handleSubmit(onLogin)} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@yourdomain.com"
                  {...loginForm.register('email')}
                  className="w-full rounded-xl border border-white/10 bg-[#15151c] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none"
                />
                {loginForm.formState.errors.email && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="admin-password" className="text-xs font-medium text-zinc-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setStatusMessage('');
                      setMode('forgot');
                    }}
                    className="text-xs font-medium text-[#ff8a47] hover:text-[#ff5c00]"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  {...loginForm.register('password')}
                  className="w-full rounded-xl border border-white/10 bg-[#15151c] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none"
                />
                {loginForm.formState.errors.password && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loginForm.formState.isSubmitting || !isConfigured}
                className="btn-orange-pill w-full rounded-full py-3 text-sm font-semibold disabled:opacity-50"
              >
                {loginForm.formState.isSubmitting ? 'Signing in...' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}

          {/* MODE 2: REQUEST PASSWORD RECOVERY */}
          {mode === 'forgot' && (
            <form onSubmit={forgotForm.handleSubmit(onRequestRecovery)} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="recover-email" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Administrator Email
                </label>
                <input
                  id="recover-email"
                  type="email"
                  {...forgotForm.register('email')}
                  placeholder="admin@yourdomain.com"
                  className="w-full rounded-xl border border-white/10 bg-[#15151c] px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none"
                />
                {forgotForm.formState.errors.email && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {forgotForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={forgotForm.formState.isSubmitting || !isConfigured}
                className="btn-orange-pill w-full rounded-full py-3 text-sm font-semibold disabled:opacity-50"
              >
                {forgotForm.formState.isSubmitting ? 'Sending...' : 'Send Recovery Link'}
              </button>

              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-xs text-zinc-400 hover:text-white"
              >
                Return to Sign In
              </button>
            </form>
          )}

          {/* MODE 3: COMPLETE PASSWORD RECOVERY */}
          {mode === 'reset' && (
            <form onSubmit={resetForm.handleSubmit(onCompleteRecovery)} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-password" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  {...resetForm.register('password')}
                  className="w-full rounded-xl border border-white/10 bg-[#15151c] px-4 py-3 text-sm text-white focus:border-[#ff5c00] focus:outline-none"
                />
                {resetForm.formState.errors.password && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {resetForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirm-password" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  {...resetForm.register('confirmPassword')}
                  className="w-full rounded-xl border border-white/10 bg-[#15151c] px-4 py-3 text-sm text-white focus:border-[#ff5c00] focus:outline-none"
                />
                {resetForm.formState.errors.confirmPassword && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {resetForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={resetForm.formState.isSubmitting}
                className="btn-orange-pill w-full rounded-full py-3 text-sm font-semibold disabled:opacity-50"
              >
                {resetForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {/* Explicit security notice: No public admin registration */}
          <div className="mt-6 flex items-center gap-2 border-t border-white/[0.08] pt-4 text-[11px] text-zinc-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#ff5c00]" aria-hidden="true" />
            <span>Public registration is disabled. Admin accounts are provisioned exclusively via Appwrite Console.</span>
          </div>
        </div>
      </PageEntrance>
    </div>
  );
}


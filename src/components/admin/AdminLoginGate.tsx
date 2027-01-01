import React, { useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AlertCircle, ArrowLeft, Loader2, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { getFriendlyErrorMessage } from '../../utils/validation';

interface AdminLoginGateProps {
  user: User | null;
  checking: boolean;
  onBackToSite: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({ user, checking, onBackToSite }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(
          err,
          'Sign-in failed. Please verify your email and password and try again.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg('Google sign-in could not complete. Please allow pop-ups or use email login.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const [delayed, setDelayed] = useState(false);
  React.useEffect(() => {
    if (!checking) {
      setDelayed(false);
      return;
    }
    const timer = window.setTimeout(() => setDelayed(true), 10000);
    return () => window.clearTimeout(timer);
  }, [checking]);
  if (checking && delayed) {
    return (
      <main className="sign-in">
        <div className="login-panel max-w-md space-y-4 rounded-lg bg-white p-7">
          <h1>Still checking access</h1>
          <p>Check your connection and try again.</p>
          <div className="actions">
            <button className="btn" onClick={() => location.reload()}>
              Retry
            </button>
            <button className="btn light" onClick={onBackToSite}>
              Back to catalogue
            </button>
          </div>
        </div>
      </main>
    );
  }
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Verifying administrator access...</span>
        </div>
      </div>
    );
  }

  // Signed in, but NOT authorised in admin_users/{uid} — never expose raw UIDs or emails
  if (user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-6">
        <div className="w-full max-w-xl space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-7">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#B91C1C]" />
            <div>
              <h1 className="font-display text-lg font-bold text-[#111827]">
                Administrator Access Not Authorised
              </h1>
              <p className="mt-1 text-sm text-[#4B5563]">
                This account has no active owner or administrator access. For security, accounts cannot
                grant themselves admin rights from the web app.
              </p>
            </div>
          </div>

          <p>Contact the site owner if you need access to the dealer workspace.</p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Public Site</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F7F8FA]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="sign-in" aria-label="Dealer sign in">
      <div className="login-panel w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to catalogue</span>
        </button>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded bg-[#0F3D2E] text-white">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-display text-lg font-bold text-[#111827]">Dealer sign in</h1>
              <p className="text-xs text-[#6B7280]">Manage vehicles, enquiries and sales</p>
            </div>
          </div>

          <form onSubmit={handleEmailSignIn} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#111827]">
                Email address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                maxLength={160}
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your work email"
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#111827]">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0F3D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#16523F] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign in</span>
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">Or</span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F7F8FA] disabled:opacity-60"
          >
            <span>Continue with Google</span>
          </button>

          <p className="mt-5 border-t border-[#E5E7EB] pt-4 text-[11px] leading-relaxed text-[#6B7280]">
            Restricted to authorised owners and administrators. Unauthorised accounts cannot view
            enquiries or edit stock.
          </p>
        </div>
      </div>
    </main>
  );
};

import React, { useState } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { getFriendlyErrorMessage } from '../../utils/validation';

interface AdminLoginGateProps {
  user: User | null;
  authLoading: boolean;
  checkingAdmin: boolean;
  isAdmin: boolean;
  onBackToSite: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  user,
  authLoading,
  checkingAdmin,
  isAdmin,
  onBackToSite,
}) => {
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
          'Sign-in failed. Please verify your email and password and try again.'
        )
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

  if (authLoading || checkingAdmin) {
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
  if (user && !isAdmin) {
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
                This account is not listed as an active administrator. For security, accounts
                cannot grant themselves admin rights from the web app.
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-xs text-[#374151]">
            <p className="font-semibold text-[#111827]">How to Authorise an Administrator</p>
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                Open Firebase Console → <strong>Authentication → Users</strong> and copy the User
                UID for your administrator account.
              </li>
              <li>
                Open <strong>Firestore Database</strong>, open the{' '}
                <code className="font-mono">admin_users</code> collection, and create a document
                with that User UID as the Document ID.
              </li>
              <li>
                Set fields <code className="font-mono">role: "admin"</code> (string) and{' '}
                <code className="font-mono">active: true</code> (boolean), then refresh this page.
              </li>
            </ol>
          </div>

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Public Catalogue</span>
        </button>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded bg-[#0F3D2E] text-white">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-display text-lg font-bold text-[#111827]">
                Dealer Admin Portal
              </h1>
              <p className="text-xs text-[#6B7280]">
                Authorised inventory &amp; content management
              </p>
            </div>
          </div>

          <form onSubmit={handleEmailSignIn} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#111827]">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                maxLength={160}
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.co.uk"
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#111827]"
              >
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
              <span>Sign In with Email &amp; Password</span>
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              Or
            </span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F7F8FA] disabled:opacity-60"
          >
            <span>Sign In with Authorised Google Account</span>
          </button>

          <p className="mt-5 border-t border-[#E5E7EB] pt-4 text-[11px] leading-relaxed text-[#6B7280]">
            Restricted to verified administrator accounts. Unauthorised accounts cannot view
            enquiries or edit stock.
          </p>
        </div>
      </div>
    </div>
  );
};

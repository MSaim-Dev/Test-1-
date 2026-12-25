import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { ArrowLeft, Check, Lock, RefreshCw } from 'lucide-react';
import { auth, BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';

interface AdminAuthGateProps {
  user: User | null;
  authReady: boolean;
  isAuthorizedAdmin: boolean;
  checkingRole: boolean;
  onRecheckAdmin: () => Promise<void>;
  onOpenStorefront: () => void;
}

function parseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Go to Authentication → Sign-in method → Email/Password and enable it, then try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Double-check your credentials or switch to Create Account for first-time setup.';
    case 'auth/email-already-in-use':
      return 'An account already exists for this email. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Please choose a password of at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
  }
}

export function AdminAuthGate({
  user,
  authReady,
  isAuthorizedAdmin,
  checkingRole,
  onRecheckAdmin,
  onOpenStorefront,
}: AdminAuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-pearl flex items-center justify-center p-6">
        <div className="text-sm text-espresso-muted">Checking admin session...</div>
      </div>
    );
  }

  // Signed in, but needs verification or admin approval
  if (user && !isAuthorizedAdmin) {
    const isBootstrapMatch =
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    const handleSendVerification = async () => {
      setError('');
      setNotice('');
      setSubmitting(true);
      try {
        await sendEmailVerification(user);
        setNotice(`Verification link sent to ${user.email}. Click it, then choose Recheck Access below.`);
      } catch (err) {
        setError(parseAuthError(err));
      } finally {
        setSubmitting(false);
      }
    };

    const handleRecheck = async () => {
      setError('');
      setNotice('');
      setSubmitting(true);
      try {
        await reload(user);
        await user.getIdToken(true);
        await onRecheckAdmin();
      } catch (err) {
        setError(parseAuthError(err));
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen bg-pearl flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-surface border border-line rounded-lg p-7 sm:p-8 space-y-5">
          <div className="space-y-1">
            <p className="font-display text-2xl font-medium text-espresso">Alder &amp; Still</p>
            <h1 className="text-base font-semibold text-espresso pt-2">
              {isBootstrapMatch && !user.emailVerified
                ? 'Verify your admin email'
                : 'Admin permission required'}
            </h1>
            <p className="text-sm text-espresso-muted leading-relaxed">
              Signed in as <span className="font-medium text-espresso">{user.email}</span>.
            </p>
          </div>

          {isBootstrapMatch && !user.emailVerified ? (
            <p className="text-sm text-espresso-muted leading-relaxed bg-pearl border border-line rounded-md p-4">
              For security, Firestore rules require a verified email before granting owner access. Send yourself a verification email, click the link inside, and refresh below.
            </p>
          ) : (
            <div className="text-xs text-espresso-muted leading-relaxed bg-pearl border border-line rounded-md p-4 space-y-2">
              <p>
                This account is not yet listed in <span className="font-medium text-espresso">adminUsers</span>.
              </p>
              <p>
                To grant access, open Firestore Console and add a document in{' '}
                <span className="font-mono text-espresso">adminUsers</span> with ID:
              </p>
              <p className="font-mono text-[11px] text-espresso break-all bg-surface border border-line rounded px-2 py-1.5">
                {user.uid}
              </p>
              <p>
                Fields: <span className="font-mono">email: &quot;{user.email}&quot;</span>,{' '}
                <span className="font-mono">role: &quot;admin&quot;</span>, and{' '}
                <span className="font-mono">createdAt</span> (timestamp).
              </p>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 text-xs text-teal-brand bg-teal-wash/60 border border-teal-line rounded-md p-3">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}
          {error && (
            <p className="text-xs text-[#9B3B2E] bg-[#FDF2F0] border border-[#F2CFC9] rounded-md p-3">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            {isBootstrapMatch && !user.emailVerified && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSendVerification}
                className="w-full py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                Send Verification Email
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={handleRecheck}
              className="w-full py-2.5 rounded-md border border-line text-sm font-medium text-espresso hover:bg-pearl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recheck Access
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full py-2 text-xs text-espresso-muted hover:text-espresso transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
          await sendEmailVerification(cred.user).catch(() => undefined);
          setNotice('Account created. A verification email has been sent to your inbox.');
        }
      }
    } catch (err) {
      setError(parseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-pearl flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-surface border border-line rounded-lg p-7 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-2xl font-medium text-espresso">Alder &amp; Still</p>
            <p className="text-xs text-espresso-muted mt-1">Store Management Console</p>
          </div>
          <Lock className="w-4 h-4 text-teal-brand mt-1.5" aria-hidden="true" />
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-1 p-1 bg-pearl-deep rounded-md" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => {
              setMode('signin');
              setError('');
              setNotice('');
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
              mode === 'signin' ? 'bg-surface text-espresso shadow-xs' : 'text-espresso-muted'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
              setNotice('');
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-surface text-espresso shadow-xs' : 'text-espresso-muted'
            }`}
          >
            Create Admin Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-espresso mb-1.5">
              Email address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={BOOTSTRAP_ADMIN_EMAIL}
              className="w-full px-3.5 py-2.5 text-sm bg-pearl border border-line rounded-md text-espresso placeholder:text-espresso-subtle"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-espresso mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 text-sm bg-pearl border border-line rounded-md text-espresso placeholder:text-espresso-subtle"
            />
          </div>

          {notice && (
            <p className="text-xs text-teal-brand bg-teal-wash/60 border border-teal-line rounded-md p-3">
              {notice}
            </p>
          )}
          {error && (
            <p className="text-xs text-[#9B3B2E] bg-[#FDF2F0] border border-[#F2CFC9] rounded-md p-3 leading-relaxed">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? mode === 'signin'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'signin'
                ? 'Sign In to Dashboard'
                : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-line flex items-center justify-between text-xs text-espresso-muted">
          <button
            type="button"
            onClick={onOpenStorefront}
            className="inline-flex items-center gap-1.5 hover:text-espresso transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to storefront
          </button>
          <span>Email/Password Auth</span>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useApp } from '../context/AppContext';

export const AdminAccessGate: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    status,
    statusLoading,
    submitting,
    authError,
    clearAuthError,
    bootstrapAdmin,
    loginAdmin,
  } = useAdminAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const needsBootstrap = Boolean(status?.needsBootstrap);
  const displayError = localError || authError;

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Enter a valid admin email address.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    const ok = await bootstrapAdmin({
      name: name.trim(),
      email: cleanEmail,
      password,
    });
    if (ok) {
      setPassword('');
      setConfirmPassword('');
      showToast('Okkhor Admin Panel initialized. Signed in as Super Admin.', 'success');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || !password) {
      setLocalError('Enter both your admin email and password.');
      return;
    }

    const ok = await loginAdmin({ email: cleanEmail, password });
    if (ok) {
      setPassword('');
      showToast('Authenticated into Okkhor Admin Panel.', 'success');
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
      {/* Subtle architectural ambient highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(77,142,255,0.12),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(223,116,18,0.08),transparent_42%)]"
      />

      {/* Top Return Bar */}
      <header className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('archive', { transition: 'push_back' })}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/25 text-xs font-bold text-on-surface-variant hover:text-on-surface hover:border-primary/40 transition-colors"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          <span>Back to Master Archive</span>
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant/25 text-[11px] font-bold uppercase tracking-wider text-primary">
          <span className="material-symbols-outlined text-sm material-symbols-filled">
            verified_user
          </span>
          <span>Okkhor Admin Panel</span>
        </div>
      </header>

      {/* Center Auth Surface */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-md rounded-2xl bg-surface-container border border-outline-variant/30 shadow-2xl overflow-hidden">
          <div className="px-6 sm:px-8 pt-7 pb-5 border-b border-outline-variant/20 bg-surface-container-low/60">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container flex items-center justify-center shadow-lg shadow-primary/20 mb-4">
              <span className="material-symbols-outlined material-symbols-filled text-2xl">
                admin_panel_settings
              </span>
            </div>
            <h1 className="font-headline text-2xl font-extrabold tracking-tight text-on-surface">
              {statusLoading
                ? 'Verifying Security Gate'
                : needsBootstrap
                  ? 'Initialize Primary Admin'
                  : 'Okkhor Admin Sign-In'}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed">
              {statusLoading
                ? 'Checking server authentication status...'
                : needsBootstrap
                  ? 'Claim the primary Super Admin credentials for the Okkhor Admin Panel. This one-time setup locks automatically once claimed.'
                  : 'Restricted to authorized Okkhor administrators and RBAC staff accounts.'}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {statusLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-10 rounded-xl bg-surface-container-high" />
                <div className="h-10 rounded-xl bg-surface-container-high" />
                <div className="h-11 rounded-xl bg-primary/20" />
              </div>
            ) : needsBootstrap ? (
              <form onSubmit={handleBootstrapSubmit} className="space-y-4">
                {displayError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-error/15 border border-error/30 text-xs font-semibold text-error flex items-start gap-2.5"
                  >
                    <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                      error
                    </span>
                    <span>{displayError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-setup-name"
                    className="block text-xs font-bold text-on-surface-variant mb-1.5"
                  >
                    Administrator Name
                  </label>
                  <input
                    id="admin-setup-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Chief Archive Administrator"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-setup-email"
                    className="block text-xs font-bold text-on-surface-variant mb-1.5"
                  >
                    Admin Email
                  </label>
                  <input
                    id="admin-setup-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@okkhor.org"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-setup-password"
                    className="block text-xs font-bold text-on-surface-variant mb-1.5"
                  >
                    Admin Password (min. 8 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="admin-setup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong admin password"
                      className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-setup-confirm"
                    className="block text-xs font-bold text-on-surface-variant mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter admin password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container font-headline font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-95 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">lock_open</span>
                  <span>{submitting ? 'Claiming Super Admin...' : 'Claim Primary Admin & Enter'}</span>
                </button>

                <p className="text-[11px] text-on-surface-variant leading-relaxed pt-1">
                  For permanent deployments, you can also configure{' '}
                  <code className="font-mono text-on-surface">ADMIN_EMAIL</code> and{' '}
                  <code className="font-mono text-on-surface">ADMIN_PASSWORD</code> in environment
                  secrets.
                </p>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {displayError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-error/15 border border-error/30 text-xs font-semibold text-error flex items-start gap-2.5"
                  >
                    <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                      gpp_bad
                    </span>
                    <span>{displayError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-bold text-on-surface-variant mb-1.5"
                  >
                    Admin Email
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@okkhor.org"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-bold text-on-surface-variant mb-1.5"
                  >
                    Admin Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your admin password"
                      className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container font-headline font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-95 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">login</span>
                  <span>{submitting ? 'Verifying Credentials...' : 'Sign In to Okkhor Admin'}</span>
                </button>

                <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between text-[11px] text-on-surface-variant">
                  <span>Role-Based Access Control Active</span>
                  <span className="font-mono uppercase text-primary font-semibold">
                    Server Verified
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-5xl w-full mx-auto text-center text-[11px] text-on-surface-variant">
        Okkhor Administrative Console • Credentials are verified server-side and sessions expire automatically.
      </footer>
    </div>
  );
};

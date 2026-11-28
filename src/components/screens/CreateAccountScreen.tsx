import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/mockArchiveData';
import { GitHubLogoSvg, GoogleLogoSvg } from '../ScholarAvatar';
import { SmartImage } from '../SmartImage';

export const CreateAccountScreen: React.FC = () => {
  const { navigate, createAccount, showToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      showToast('Please accept the Archival Terms of Scholarship to proceed.', 'warning');
      return;
    }
    createAccount(fullName || 'Okkhor Scholar', email || 'learner@okkhor.edu');
    navigate('home', { transition: 'push' });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between editorial-grid">
      {/* Top Bar */}
      <header className="h-16 px-6 lg:px-12 flex items-center justify-between border-b border-outline-variant/20 bg-surface/85 backdrop-blur-md">
        <div
          onClick={() => navigate('landing', { transition: 'push_back' })}
          className="cursor-pointer text-2xl font-extrabold font-headline tracking-tight text-on-surface"
        >
          Okkhor
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-on-surface-variant hidden sm:inline">Already registered?</span>
          <a
            href="#sign-in"
            onClick={(e) => {
              e.preventDefault();
              navigate('sign-in', { transition: 'none' });
            }}
            className="px-4 py-2 rounded-lg bg-surface-container-high border border-outline-variant/35 font-bold hover:bg-surface-container-highest transition-colors"
          >
            Sign In
          </a>
        </div>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-surface-container border border-outline-variant/30 shadow-2xl">
          <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-8 bg-surface-container-low">
            <SmartImage
              src={IMAGES.heroWorkspace}
              alt="Okkhor Learner Onboarding"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="relative z-10 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                Learner Initialization
              </span>
              <h2 className="font-headline font-extrabold text-2xl leading-tight">
                Begin Your Illuminated Research Archive
              </h2>
            </div>
            <ul className="relative z-10 space-y-2.5 text-xs text-on-surface">
              <li className="flex items-center gap-2 bg-surface/85 backdrop-blur-md px-3 py-2 rounded-lg border border-outline-variant/25">
                <span className="material-symbols-outlined text-base text-primary">auto_stories</span>
                1,420+ curated monographs & audio briefs
              </li>
              <li className="flex items-center gap-2 bg-surface/85 backdrop-blur-md px-3 py-2 rounded-lg border border-outline-variant/25">
                <span className="material-symbols-outlined text-base text-tertiary">translate</span>
                Synchronized English & বাংলা annotations
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 space-y-5">
            <div>
              <h1 className="font-headline font-extrabold text-2xl sm:text-3xl">
                Create Your Account
              </h1>
              <p className="text-xs text-on-surface-variant mt-1">
                Join scholars, engineers, and philologists across the Okkhor network.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Arnab Chatterjee"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="scholar@university.edu"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-4 py-2.5 pr-11 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-lg">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded accent-primary"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => showToast('Archival Terms of Scholarship opened.', 'info')}
                    className="text-primary hover:underline font-semibold"
                  >
                    Terms
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => showToast('Privacy & Citation Charter opened.', 'info')}
                    className="text-primary hover:underline font-semibold"
                  >
                    Privacy Charter
                  </button>
                  .
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-95"
              >
                Initialize Account
              </button>
            </form>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  createAccount('Dr. Arnab Chatterjee', 'arnab@google.edu');
                  navigate('home', { transition: 'push' });
                }}
                className="py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold flex items-center justify-center gap-2 hover:bg-surface-container-highest"
              >
                <GoogleLogoSvg />
                Google
              </button>
              <button
                type="button"
                onClick={() => {
                  createAccount('Dr. Arnab Chatterjee', 'arnab@github.io');
                  navigate('home', { transition: 'push' });
                }}
                className="py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold flex items-center justify-center gap-2 hover:bg-surface-container-highest"
              >
                <GitHubLogoSvg />
                GitHub
              </button>
            </div>

            <div className="text-center text-xs text-on-surface-variant pt-1">
              <button
                type="button"
                onClick={() =>
                  showToast('Institutional SSO is available for partner universities.', 'info')
                }
                className="hover:text-on-surface underline"
              >
                Institutional Partner Access
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 px-6 text-center text-[11px] text-outline">
        Okkhor Learner Onboarding • Open &amp; Institutional Fellowship Network
      </footer>
    </div>
  );
};

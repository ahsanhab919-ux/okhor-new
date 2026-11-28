import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/mockArchiveData';
import { AppleLogoSvg, GoogleLogoSvg } from '../ScholarAvatar';
import { SmartImage } from '../SmartImage';

export const SignInScreen: React.FC = () => {
  const { navigate, signIn, showToast } = useApp();
  const [email, setEmail] = useState('a.chatterjee@dhaka-archive.edu');
  const [password, setPassword] = useState('••••••••••••');
  const [rememberSession, setRememberSession] = useState(true);
  const [banglaLabels, setBanglaLabels] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(email);
    navigate('home', { transition: 'push' });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between editorial-grid">
      {/* Top Bar */}
      <header className="h-16 px-6 lg:px-12 flex items-center justify-between border-b border-outline-variant/20 bg-surface/80 backdrop-blur-md">
        <div
          onClick={() => navigate('landing', { transition: 'push_back' })}
          className="cursor-pointer text-2xl font-extrabold font-headline tracking-tight text-on-surface"
        >
          Okkhor
        </div>
        <div className="flex items-center gap-4">
          <a
            href="#landing"
            onClick={(e) => {
              e.preventDefault();
              navigate('landing', { transition: 'push_back' });
            }}
            className="text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Landing Page
          </a>
          <button
            type="button"
            onClick={() => setBanglaLabels((b) => !b)}
            className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base text-primary">language</span>
            {banglaLabels ? 'বাংলা' : 'EN'}
          </button>
        </div>
      </header>

      {/* Main Split Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-surface-container border border-outline-variant/30 shadow-2xl">
          {/* Left Editorial Visual */}
          <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-8 bg-surface-container-low">
            <SmartImage
              src={IMAGES.vellum}
              alt="Illuminated Archive Manuscript"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="relative z-10 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-tertiary">
                Scholarly Access
              </span>
              <h2 className="font-headline font-extrabold text-2xl leading-tight">
                Resume Your Annotated Studies
              </h2>
            </div>
            <div className="relative z-10 p-4 rounded-xl bg-surface/85 backdrop-blur-md border border-outline-variant/30 space-y-1">
              <p className="text-xs font-bangla text-on-surface">
                “আর্কাইভে প্রবেশ করে আপনার সংরক্ষিত গবেষণা ও পাঠ্যক্রম চালিয়ে যান।”
              </p>
              <p className="text-[11px] text-on-surface-variant">
                Synced across desktop & mobile
              </p>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
            <div>
              <h1 className="font-headline font-extrabold text-2xl sm:text-3xl">
                {banglaLabels ? 'অক্ষরে সাইন ইন করুন' : 'Sign In to Okkhor'}
              </h1>
              <p className="text-xs text-on-surface-variant mt-1">
                Access your illuminated monographs, saved paths, and peer discussions.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Institutional or Personal Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-on-surface-variant">Password</label>
                  <button
                    type="button"
                    onClick={() =>
                      showToast('Password reset dispatch queued to your archive email.', 'info')
                    }
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="rounded accent-primary"
                />
                Remember my session for 30 days
              </label>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-95 transition-opacity"
              >
                {banglaLabels ? 'প্রবেশ করুন' : 'Sign In'}
              </button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-outline-variant/25" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-widest">
                <span className="px-3 bg-surface-container text-outline">Or continue with</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  signIn('scholar@google.edu', 'Dr. Arnab Chatterjee');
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
                  signIn('scholar@icloud.edu', 'Dr. Arnab Chatterjee');
                  navigate('home', { transition: 'push' });
                }}
                className="py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold flex items-center justify-center gap-2 hover:bg-surface-container-highest"
              >
                <AppleLogoSvg />
                Apple
              </button>
            </div>

            <p className="text-center text-xs text-on-surface-variant">
              New to the Illuminated Archive?{' '}
              <a
                href="#create-account"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('create-account', { transition: 'push' });
                }}
                className="font-bold text-primary hover:underline"
              >
                Create an account
              </a>
            </p>
          </div>
        </div>
      </main>

      <footer className="py-5 px-6 text-center text-[11px] text-outline">
        Okkhor Federated Authentication • End-to-End Archival Integrity
      </footer>
    </div>
  );
};

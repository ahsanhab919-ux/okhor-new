import React from 'react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/mockArchiveData';
import { ScholarAvatar } from '../ScholarAvatar';

export const ProfileScreen: React.FC = () => {
  const { navigate, user, savedEpisodeIds, signOut, showToast } = useApp();

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('home', { transition: 'push_back' })}
            className="flex items-center gap-2 text-sm font-semibold text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            <span>Home</span>
          </button>
          <span className="font-headline font-bold text-base">Scholar Profile</span>
          <button
            type="button"
            onClick={() => navigate('appearance-settings', { transition: 'push' })}
            aria-label="Appearance"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">palette</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Identity Card */}
        <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-5">
          <div className="flex items-center gap-4">
            <ScholarAvatar
              name={user.name}
              initials={user.avatarInitials}
              image={IMAGES.scholarPortrait}
              size="xl"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline font-extrabold text-xl text-on-surface truncate">
                  {user.name}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                    user.tier === 'PRO'
                      ? 'bg-tertiary/20 text-tertiary border border-tertiary/40'
                      : 'bg-primary/15 text-primary border border-primary/30'
                  }`}
                >
                  {user.tier} TIER
                </span>
              </div>
              <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
              <p className="text-xs text-primary font-medium">{user.institution}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-outline-variant/20 text-center">
            <div className="p-3 rounded-xl bg-surface-container-low">
              <p className="font-headline font-extrabold text-lg text-on-surface">
                {savedEpisodeIds.length}
              </p>
              <p className="text-[11px] text-on-surface-variant">Saved Studies</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low">
              <p className="font-headline font-extrabold text-lg text-on-surface">
                {user.completedPathsCount}
              </p>
              <p className="text-[11px] text-on-surface-variant">Completed Paths</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low">
              <p className="font-headline font-extrabold text-lg text-on-surface">
                {user.readingHours}h
              </p>
              <p className="text-[11px] text-on-surface-variant">Study Hours</p>
            </div>
          </div>
        </section>

        {/* Upgrade Promo Banner */}
        {user.tier !== 'PRO' && (
          <section className="p-5 rounded-2xl bg-gradient-to-r from-primary/15 via-surface-container to-tertiary/15 border border-primary/30 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">
                Okkhor Fellowship
              </span>
              <h2 className="font-headline font-bold text-base">
                Unlock Unlimited Archival Dossiers
              </h2>
              <p className="text-xs text-on-surface-variant">
                Access offline PDFs, 4K seminar streams, and scholar annotations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('settings', { transition: 'push' })}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow hover:opacity-95"
            >
              Upgrade to Premium
            </button>
          </section>
        )}

        {/* Menu List */}
        <section className="rounded-2xl bg-surface-container border border-outline-variant/30 divide-y divide-outline-variant/20 overflow-hidden">
          <button
            type="button"
            onClick={() => navigate('analytics', { transition: 'push' })}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-high transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <span className="material-symbols-outlined text-primary">terminal</span>
              <div>
                <span className="text-sm font-bold text-on-surface block">Scholar OS Workspace</span>
                <span className="text-[11px] text-on-surface-variant">
                  Analytics, Studio, Research Vault, Revenue &amp; Wallet
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-primary">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('settings', { transition: 'push' })}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-high transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <span className="material-symbols-outlined text-primary">workspace_premium</span>
              <span className="text-sm font-semibold">Subscription Plan</span>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('appearance-settings', { transition: 'push' })}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-high transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <span className="material-symbols-outlined text-primary">settings</span>
              <span className="text-sm font-semibold">Settings</span>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('library', { transition: 'push' })}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-high transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <span className="material-symbols-outlined text-tertiary">bookmarks</span>
              <div>
                <span className="text-sm font-semibold block">My Saved Library &amp; Notes</span>
                <span className="text-[11px] text-on-surface-variant">
                  Saved studies, offline cache &amp; timestamped bookmarks
                </span>
              </div>
            </div>
            <span className="text-xs font-bold text-primary">{savedEpisodeIds.length}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('archive', { transition: 'push' })}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-high transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <span className="material-symbols-outlined text-primary">task_alt</span>
              <span className="text-sm font-semibold">Completed Paths</span>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
          </button>
        </section>

        {/* Sign Out */}
        <button
          type="button"
          onClick={() => {
            signOut();
            navigate('sign-in', { transition: 'push' });
          }}
          className="w-full py-3.5 rounded-xl bg-error-container/30 border border-error/30 text-error text-sm font-bold hover:bg-error-container/50 transition-colors"
        >
          Log out from Okkhor
        </button>

        {/* Footer Links */}
        <footer className="pt-2 pb-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-on-surface-variant">
          {['Latest', 'Samples', 'About', 'Help', 'Privacy', 'Terms'].map((link) => (
            <button
              key={link}
              type="button"
              onClick={() => {
                if (link === 'Latest' || link === 'Samples') {
                  navigate('archive', { transition: 'none' });
                } else {
                  showToast(`${link} documentation opened in archival viewer.`, 'info');
                }
              }}
              className="hover:text-on-surface"
            >
              {link}
            </button>
          ))}
        </footer>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-50 bg-surface/95 backdrop-blur-md border-t border-outline-variant/25">
        <div className="max-w-2xl mx-auto h-16 px-4 flex items-center justify-around">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigate('home', { transition: 'none' });
            }}
            className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">home</span>
            <span className="text-[11px] font-medium">Home</span>
          </a>
          <a
            href="#explore"
            onClick={(e) => {
              e.preventDefault();
              navigate('explore', { transition: 'none' });
            }}
            className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">search</span>
            <span className="text-[11px] font-medium">Explore</span>
          </a>
          <a
            href="#paths"
            onClick={(e) => {
              e.preventDefault();
              navigate('archive', { transition: 'none' });
            }}
            className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">auto_stories</span>
            <span className="text-[11px] font-medium">Paths</span>
          </a>
          <a
            href="#community"
            onClick={(e) => {
              e.preventDefault();
              navigate('community', { transition: 'none' });
            }}
            className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">group</span>
            <span className="text-[11px] font-medium">Community</span>
          </a>
          <button type="button" className="flex flex-col items-center gap-0.5 text-primary">
            <span className="material-symbols-outlined material-symbols-filled text-xl">
              person
            </span>
            <span className="text-[11px] font-bold">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/mockArchiveData';
import { ThemeMode } from '../../types/okkhor';
import { ScholarAvatar } from '../ScholarAvatar';

export const SettingsScreen: React.FC = () => {
  const {
    navigate,
    user,
    updateUserProfile,
    upgradeToPro,
    signOut,
    settings,
    updateSettings,
    setTheme,
    showToast,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'Account' | 'Security' | 'Billing'>('Account');
  const [nameInput, setNameInput] = useState(user.name);
  const [emailInput, setEmailInput] = useState(user.email);
  const [bioInput, setBioInput] = useState(user.bio);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({ name: nameInput, email: emailInput, bio: bioInput });
    showToast('Archive settings and scholar profile saved.', 'success');
  };

  const handleDiscard = () => {
    setNameInput(user.name);
    setEmailInput(user.email);
    setBioInput(user.bio);
    showToast('Unsaved profile edits discarded.', 'info');
  };

  const matchesSearch = (label: string) =>
    !searchTerm.trim() || label.toLowerCase().includes(searchTerm.trim().toLowerCase());

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div
          onClick={() => navigate('archive', { transition: 'push_back' })}
          className="cursor-pointer text-xl font-extrabold font-headline tracking-tight text-on-surface"
        >
          Okkhor Archive
        </div>

        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <span className="material-symbols-outlined text-lg text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search archive settings..."
              className="w-full pl-10 pr-4 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => showToast('Archive Preferences Help opened.', 'info')}
            aria-label="Help"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">help</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('profile', { transition: 'push' })}
            aria-label="Profile"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1360px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Left Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-low/50 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
              Control Center
            </p>
            {(['Account', 'Security', 'Billing'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setActiveTab(item)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === item
                    ? 'bg-primary/15 text-primary'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-base">
                  {item === 'Account'
                    ? 'manage_accounts'
                    : item === 'Security'
                      ? 'shield'
                      : 'credit_card'}
                </span>
                {item}
              </button>
            ))}

            <a
              href="#appearance"
              onClick={(e) => {
                e.preventDefault();
                navigate('appearance-settings', { transition: 'push' });
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">palette</span>
              <span>Appearance</span>
            </a>

            <a
              href="#notifications"
              onClick={(e) => {
                e.preventDefault();
                navigate('notifications', { transition: 'push' });
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">notifications</span>
              <span>Notifications</span>
            </a>
          </div>

          <div className="space-y-3">
            {user.tier !== 'PRO' ? (
              <div className="p-4 rounded-xl bg-gradient-to-br from-primary/15 to-tertiary/15 border border-primary/30 space-y-2.5">
                <p className="text-xs font-bold text-on-surface">Upgrade to Okkhor Pro</p>
                <p className="text-[11px] text-on-surface-variant">
                  Unlock unlimited archival downloads and peer colloquia.
                </p>
                <button
                  type="button"
                  onClick={upgradeToPro}
                  className="w-full py-2 rounded-lg bg-primary text-on-primary text-xs font-bold"
                >
                  Upgrade to Pro
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-tertiary/15 border border-tertiary/35 text-xs font-bold text-tertiary">
                PRO FELLOWSHIP ACTIVE
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                signOut();
                navigate('sign-in', { transition: 'push' });
              }}
              className="w-full py-2 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-error hover:bg-error-container/30"
            >
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Settings Body */}
        <main className="flex-1 p-6 lg:p-10 space-y-8 min-w-0">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
              {activeTab} Preferences
            </span>
            <h1 className="text-3xl font-extrabold font-headline mt-1">
              Okkhor Desktop Settings
            </h1>
          </div>

          <form onSubmit={handleSave} className="space-y-8">
            {/* Profile Section */}
            {matchesSearch('profile name email bio') && (
              <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <ScholarAvatar
                      name={nameInput}
                      initials={user.avatarInitials}
                      image={IMAGES.scholarPortrait}
                      size="lg"
                    />
                    <div>
                      <h2 className="font-headline font-bold text-lg">{nameInput}</h2>
                      <p className="text-xs text-on-surface-variant">
                        Tier: <strong className="text-primary">{user.tier}</strong> •{' '}
                        {user.institution}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => showToast('Portrait synced with institutional ID.', 'success')}
                      className="px-3.5 py-2 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-semibold"
                    >
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        showToast('Password verification link sent to your email.', 'info')
                      }
                      className="px-3.5 py-2 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-semibold"
                    >
                      Change Password
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant">
                    Research Bio
                  </label>
                  <textarea
                    rows={2}
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </section>
            )}

            {/* Theme & Font Quick Controls */}
            {matchesSearch('theme dark light system font') && (
              <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline font-bold text-lg">Display &amp; Typography</h2>
                  <button
                    type="button"
                    onClick={() => navigate('appearance-settings', { transition: 'push' })}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Open Appearance Studio →
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {(['dark', 'light', 'system'] as ThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTheme(mode)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        settings.theme === mode
                          ? 'bg-primary/15 border-primary text-on-surface'
                          : 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-lg mb-1 block">
                        {mode === 'dark'
                          ? 'dark_mode'
                          : mode === 'light'
                            ? 'light_mode'
                            : 'devices'}
                      </span>
                      <span className="text-xs font-bold capitalize">{mode} Mode</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Global Reading Scale</span>
                    <span className="text-primary">{12 + settings.fontScale * 1.2}px base</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={settings.fontScale}
                    onChange={(e) => updateSettings({ fontScale: Number(e.target.value) })}
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>
              </section>
            )}

            {/* Notification & Accessibility Toggles */}
            {matchesSearch('email push weekly screen reader') && (
              <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-4">
                <h2 className="font-headline font-bold text-lg">Dispatches &amp; Accessibility</h2>
                {[
                  {
                    key: 'emailDispatch' as const,
                    title: 'Email Dispatch',
                    desc: 'Receive episode release dossiers and citation alerts via email.',
                  },
                  {
                    key: 'systemPush' as const,
                    title: 'System Push Alerts',
                    desc: 'Immediate browser alerts for peer replies and colloquia.',
                  },
                  {
                    key: 'weeklyRoundups' as const,
                    title: 'Weekly Roundups',
                    desc: 'Sunday morning synthesis of top archival publications.',
                  },
                  {
                    key: 'screenReaderOptimized' as const,
                    title: 'Screen Reader Optimization',
                    desc: 'Enhanced semantic landmarks and math notation hints.',
                  },
                ].map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl bg-surface-container-low cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold">{toggle.title}</p>
                      <p className="text-xs text-on-surface-variant">{toggle.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[toggle.key]}
                      onChange={(e) => updateSettings({ [toggle.key]: e.target.checked })}
                      className="w-4 h-4 accent-primary"
                    />
                  </label>
                ))}
              </section>
            )}

            {/* Save / Discard */}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleDiscard}
                className="px-5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold hover:bg-surface-container-highest"
              >
                Discard Changes
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow-lg shadow-primary/20"
              >
                Save Archive Settings
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/mockArchiveData';
import { ScreenId } from '../types/okkhor';
import { ScholarAvatar } from './ScholarAvatar';

interface ScholarOsShellProps {
  activeScreen:
    | 'analytics'
    | 'creator-studio'
    | 'repository'
    | 'revenue'
    | 'wallet'
    | 'permissions';
  sidebarTitle?: string;
  sidebarSubtitle?: string;
  sidebarIcon?: string;
  topSearchPlaceholder?: string;
  topSearchValue?: string;
  onTopSearchChange?: (val: string) => void;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: {
  screen: ScholarOsShellProps['activeScreen'];
  label: string;
  shortLabel: string;
  icon: string;
}[] = [
  { screen: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: 'dashboard' },
  { screen: 'creator-studio', label: 'Content Studio', shortLabel: 'Studio', icon: 'video_library' },
  { screen: 'repository', label: 'Research Vault', shortLabel: 'Vault', icon: 'database' },
  { screen: 'revenue', label: 'Revenue', shortLabel: 'Revenue', icon: 'payments' },
  { screen: 'wallet', label: 'Wallet & Payouts', shortLabel: 'Wallet', icon: 'account_balance_wallet' },
  { screen: 'permissions', label: 'Permissions', shortLabel: 'Access', icon: 'admin_panel_settings' },
];

const TOP_TABS: { screen: ScholarOsShellProps['activeScreen']; label: string }[] = [
  { screen: 'analytics', label: 'Dashboard' },
  { screen: 'creator-studio', label: 'Studio' },
  { screen: 'repository', label: 'Repository' },
  { screen: 'revenue', label: 'Monetization' },
  { screen: 'wallet', label: 'Wallet' },
  { screen: 'permissions', label: 'Permissions' },
];

export const ScholarOsShell: React.FC<ScholarOsShellProps> = ({
  activeScreen,
  sidebarTitle = 'Okkhor Scholar',
  sidebarSubtitle = 'Enterprise Creator',
  sidebarIcon = 'terminal',
  topSearchPlaceholder,
  topSearchValue,
  onTopSearchChange,
  children,
}) => {
  const { navigate, user, unreadCount, settings, setTheme, showToast } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const goTo = (screen: ScreenId, transition: 'none' | 'push' | 'push_back' | 'slide_up' = 'none') => {
    setMobileMenuOpen(false);
    navigate(screen, { transition });
  };

  const toggleTheme = () => {
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-0 h-screen bg-surface-container-lowest border-r border-outline-variant/20 py-6 px-4 gap-4 z-40">
        <button
          type="button"
          onClick={() => goTo('archive', 'push_back')}
          className="flex items-center gap-3 px-2 mb-2 text-left group"
          title="Back to Okkhor Master Archive"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-container to-primary flex items-center justify-center shadow-md shadow-primary/15 shrink-0">
            <span className="material-symbols-outlined material-symbols-filled text-on-primary-container text-xl">
              {sidebarIcon}
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-base font-extrabold font-headline text-primary tracking-tight leading-none truncate group-hover:underline">
              {sidebarTitle}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold mt-1 truncate">
              {sidebarSubtitle}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => goTo('creator-studio', 'slide_up')}
          className="w-full bg-gradient-to-br from-primary-container to-primary text-on-primary-container font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm shadow-lg shadow-primary/15 hover:opacity-95 active:scale-[0.98] transition-all"
        >
          <span className="material-symbols-outlined text-lg">add_circle</span>
          <span>New Upload</span>
        </button>

        <nav className="flex flex-col gap-1 flex-1 overflow-y-auto custom-scrollbar pt-1">
          {SIDEBAR_ITEMS.map((item) => {
            const active = item.screen === activeScreen;
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => goTo(item.screen, 'none')}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-headline text-sm transition-all text-left ${
                  active
                    ? 'bg-surface-container text-primary font-bold border border-primary/20'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-medium'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-xl ${
                    active ? 'material-symbols-filled text-primary' : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="my-2 border-t border-outline-variant/15" />

          <button
            type="button"
            onClick={() => goTo('archive', 'push_back')}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-headline text-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all text-left"
          >
            <span className="material-symbols-outlined text-xl">library_books</span>
            <span>Master Archive</span>
          </button>

          <button
            type="button"
            onClick={() => showToast('Scholar OS documentation & enterprise support desk ready.', 'info')}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-headline text-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all text-left"
          >
            <span className="material-symbols-outlined text-xl">help_outline</span>
            <span>Support</span>
          </button>
        </nav>

        <div className="pt-3 border-t border-outline-variant/15">
          <button
            type="button"
            onClick={() => {
              showToast('Returned to Okkhor Master Archive Library.', 'info');
              goTo('archive', 'push_back');
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-headline text-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all"
          >
            <span className="material-symbols-outlined text-xl">logout</span>
            <span>Exit Scholar OS</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/65 backdrop-blur-sm flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-64 bg-surface-container-lowest h-full p-5 flex flex-col gap-4 border-r border-outline-variant/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-headline font-extrabold text-primary text-base">
                Okkhor Scholar OS
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => goTo('creator-studio', 'slide_up')}
              className="w-full bg-gradient-to-br from-primary-container to-primary text-on-primary-container font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <span className="material-symbols-outlined text-lg">add_circle</span>
              New Upload
            </button>
            <nav className="flex flex-col gap-1 flex-1">
              {SIDEBAR_ITEMS.map((item) => {
                const active = item.screen === activeScreen;
                return (
                  <button
                    key={item.screen}
                    type="button"
                    onClick={() => goTo(item.screen, 'none')}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-left ${
                      active
                        ? 'bg-surface-container text-primary font-bold'
                        : 'text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg">{item.icon}</span>
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => goTo('archive', 'push_back')}
                className="mt-2 flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-lg">library_books</span>
                Back to Master Archive
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 bg-surface-container-low pb-20 lg:pb-0">
        {/* Top Utility & Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-b border-outline-variant/20 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Scholar OS menu"
              className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>

            <button
              type="button"
              onClick={() => goTo('analytics', 'none')}
              className="font-headline font-extrabold text-lg text-primary tracking-tight shrink-0"
            >
              Okkhor Scholar OS
            </button>

            <nav className="hidden xl:flex items-center gap-1 ml-2">
              {TOP_TABS.map((tab) => {
                const active = tab.screen === activeScreen;
                return (
                  <button
                    key={tab.screen}
                    type="button"
                    onClick={() => goTo(tab.screen, 'none')}
                    className={`px-3 py-1.5 rounded-lg font-headline text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-primary/15 text-primary'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {topSearchPlaceholder && onTopSearchChange && (
              <div className="hidden md:flex items-center relative ml-2 w-60">
                <span className="material-symbols-outlined text-base text-outline absolute left-3 pointer-events-none">
                  search
                </span>
                <input
                  type="search"
                  value={topSearchValue ?? ''}
                  onChange={(e) => onTopSearchChange(e.target.value)}
                  placeholder={topSearchPlaceholder}
                  className="w-full pl-9 pr-3 py-1.5 rounded-full bg-surface-container-high border border-outline-variant/25 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title="Toggle light/dark mode"
              className="p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-xl">
                {settings.theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => goTo('notifications', 'push')}
              aria-label="Notifications"
              className="relative p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
              )}
            </button>
            <button
              type="button"
              onClick={() => goTo('settings', 'push')}
              aria-label="Settings"
              className="p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-xl">settings</span>
            </button>
            <button
              type="button"
              onClick={() => goTo('profile', 'push')}
              className="flex items-center gap-2.5 pl-2 border-l border-outline-variant/25 text-left"
              title="Open Scholar Profile"
            >
              <div className="hidden sm:block text-right">
                <p className="text-xs font-bold text-on-surface leading-none">{user.name}</p>
                <p className="text-[10px] text-primary font-bold mt-0.5 uppercase tracking-wider">
                  {user.tier} SCHOLAR
                </p>
              </div>
              <ScholarAvatar
                name={user.name}
                initials={user.avatarInitials}
                image={IMAGES.scholarPortrait}
                size="sm"
              />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/20 flex items-center justify-around px-2">
        {SIDEBAR_ITEMS.map((item) => {
          const active = item.screen === activeScreen;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => goTo(item.screen, 'none')}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg ${
                active ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-xl ${
                  active ? 'material-symbols-filled' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[10px] font-semibold">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

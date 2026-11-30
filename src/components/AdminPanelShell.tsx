import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useApp } from '../context/AppContext';
import {
  ADMIN_CONSOLE_REQUIRED_PERMISSION,
  ADMIN_PERMISSIONS_CATALOG,
  AdminConsoleScreen,
} from '../types/adminRbac';
import { ScreenId } from '../types/okkhor';
import { AdminAccessGate } from './AdminAccessGate';
import { ScholarAvatar } from './ScholarAvatar';

interface AdminPanelShellProps {
  activeScreen: AdminConsoleScreen;
  sidebarTitle?: string;
  sidebarSubtitle?: string;
  sidebarIcon?: string;
  topSearchPlaceholder?: string;
  topSearchValue?: string;
  onTopSearchChange?: (val: string) => void;
  children: React.ReactNode;
}

interface AdminNavItem {
  screen: AdminConsoleScreen;
  label: string;
  shortLabel: string;
  icon: string;
  section: 'governance' | 'finance' | 'security';
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { screen: 'admin-panel', label: 'System Overview', shortLabel: 'Overview', icon: 'dashboard', section: 'governance' },
  { screen: 'admin-users', label: 'User Management', shortLabel: 'Users', icon: 'group', section: 'governance' },
  { screen: 'admin-scholars', label: 'Scholar Verification', shortLabel: 'Scholars', icon: 'school', section: 'governance' },
  { screen: 'admin-content', label: 'Content Governance', shortLabel: 'Content', icon: 'library_books', section: 'governance' },
  { screen: 'admin-bulk-upload', label: 'Bulk Ingestion', shortLabel: 'Ingest', icon: 'cloud_upload', section: 'governance' },
  { screen: 'admin-payments', label: 'Payments & Revenue', shortLabel: 'Payments', icon: 'payments', section: 'finance' },
  { screen: 'admin-analytics', label: 'Platform Analytics', shortLabel: 'Analytics', icon: 'monitoring', section: 'finance' },
  { screen: 'admin-communications', label: 'Broadcast Center', shortLabel: 'Comms', icon: 'campaign', section: 'finance' },
  { screen: 'tasks', label: 'Task Delegation', shortLabel: 'Tasks', icon: 'assignment_ind', section: 'security' },
  { screen: 'permissions', label: 'RBAC & Access', shortLabel: 'RBAC', icon: 'admin_panel_settings', section: 'security' },
  { screen: 'admin-settings', label: 'System Settings', shortLabel: 'Settings', icon: 'tune', section: 'security' },
];

const NAV_SECTIONS: { id: AdminNavItem['section']; heading: string }[] = [
  { id: 'governance', heading: 'Platform Governance' },
  { id: 'finance', heading: 'Revenue & Comms' },
  { id: 'security', heading: 'Operations & RBAC' },
];

const TOP_QUICK_TABS: { screen: AdminConsoleScreen; label: string }[] = [
  { screen: 'admin-panel', label: 'Overview' },
  { screen: 'admin-users', label: 'Users' },
  { screen: 'admin-content', label: 'Content' },
  { screen: 'admin-analytics', label: 'Analytics' },
  { screen: 'tasks', label: 'Tasks' },
  { screen: 'permissions', label: 'RBAC' },
];

const MOBILE_BOTTOM_ITEMS: AdminConsoleScreen[] = [
  'admin-panel',
  'admin-users',
  'admin-content',
  'tasks',
  'permissions',
];

export const AdminPanelShell: React.FC<AdminPanelShellProps> = ({
  activeScreen,
  sidebarTitle = 'Okkhor Admin',
  sidebarSubtitle = 'Platform Governance',
  sidebarIcon = 'admin_panel_settings',
  topSearchPlaceholder,
  topSearchValue,
  onTopSearchChange,
  children,
}) => {
  const { navigate, settings, setTheme, showToast } = useApp();
  const { session, hasPermission, logoutAdmin } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Strictly gate every Okkhor Admin Panel screen behind Admin Email & Password verification
  if (!session) {
    return <AdminAccessGate />;
  }

  const requiredPermission = ADMIN_CONSOLE_REQUIRED_PERMISSION[activeScreen];
  const canAccessActiveScreen = hasPermission(requiredPermission);
  const firstAllowedScreen =
    ADMIN_NAV_ITEMS.find((item) => hasPermission(ADMIN_CONSOLE_REQUIRED_PERMISSION[item.screen]))
      ?.screen ?? null;
  const requiredPermMeta = ADMIN_PERMISSIONS_CATALOG.find((p) => p.id === requiredPermission);

  const goTo = (screen: ScreenId, transition: 'none' | 'push' | 'push_back' | 'slide_up' = 'none') => {
    setMobileMenuOpen(false);
    navigate(screen, { transition });
  };

  const toggleTheme = () => {
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  const handleAdminSignOut = async () => {
    setMobileMenuOpen(false);
    await logoutAdmin();
    showToast('Signed out of Okkhor Admin Panel.', 'info');
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-0 h-screen bg-surface-container-lowest border-r border-outline-variant/20 py-5 px-3.5 gap-3.5 z-40">
        <button
          type="button"
          onClick={() => goTo(firstAllowedScreen ?? 'admin-panel', 'none')}
          className="flex items-center gap-3 px-2 text-left group shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-container to-primary flex items-center justify-center shadow-md shadow-primary/15 shrink-0">
            <span className="material-symbols-outlined material-symbols-filled text-on-primary-container text-lg">
              {sidebarIcon}
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold font-headline text-primary tracking-tight leading-none truncate group-hover:underline">
              {sidebarTitle}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold mt-1 truncate">
              {sidebarSubtitle}
            </div>
          </div>
        </button>

        {/* Active Authenticated Role Block */}
        <div className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/20 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">
              Active RBAC Role
            </div>
            <div className="text-xs font-extrabold text-primary truncate">{session.role}</div>
          </div>
          <span className="material-symbols-outlined text-primary text-lg material-symbols-filled shrink-0">
            verified_user
          </span>
        </div>

        <nav className="flex flex-col gap-3 flex-1 overflow-y-auto custom-scrollbar pr-0.5">
          {NAV_SECTIONS.map((sec) => {
            const items = ADMIN_NAV_ITEMS.filter((i) => i.section === sec.id);
            return (
              <div key={sec.id} className="space-y-0.5">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-outline">
                  {sec.heading}
                </div>
                {items.map((item) => {
                  const active = item.screen === activeScreen;
                  const allowed = hasPermission(ADMIN_CONSOLE_REQUIRED_PERMISSION[item.screen]);
                  return (
                    <button
                      key={item.screen}
                      type="button"
                      onClick={() => goTo(item.screen, 'none')}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl font-headline text-[13px] transition-all text-left ${
                        active
                          ? 'bg-surface-container text-primary font-bold border border-primary/20'
                          : allowed
                            ? 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-medium'
                            : 'text-on-surface-variant/50 hover:bg-surface-container/50 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`material-symbols-outlined text-[18px] shrink-0 ${
                            active ? 'material-symbols-filled text-primary' : ''
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {!allowed && (
                        <span
                          className="material-symbols-outlined text-sm text-outline shrink-0"
                          title={`Restricted for ${session.role}`}
                        >
                          lock
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          <div className="pt-2 border-t border-outline-variant/15 space-y-0.5">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-outline">
              Platform Surfaces
            </div>
            <button
              type="button"
              onClick={() => goTo('analytics', 'push')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-headline text-[13px] text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all text-left"
            >
              <span className="material-symbols-outlined text-[18px]">workspace_premium</span>
              <span className="truncate">Scholar OS (Creators)</span>
            </button>

            <button
              type="button"
              onClick={() => goTo('archive', 'push_back')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-headline text-[13px] text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all text-left"
            >
              <span className="material-symbols-outlined text-[18px]">auto_stories</span>
              <span className="truncate">Master Archive</span>
            </button>
          </div>
        </nav>

        <div className="pt-2.5 border-t border-outline-variant/15 shrink-0">
          <button
            type="button"
            onClick={() => void handleAdminSignOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-headline text-[13px] font-semibold text-error hover:bg-error/10 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Admin Sign Out</span>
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
            className="w-72 bg-surface-container-lowest h-full p-5 flex flex-col gap-4 border-r border-outline-variant/25 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-headline font-extrabold text-primary text-base">
                Okkhor Admin Panel
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/20">
              <div className="text-xs font-bold text-on-surface truncate">{session.name}</div>
              <div className="text-[11px] font-bold text-primary">{session.role}</div>
            </div>
            <nav className="flex flex-col gap-1 flex-1">
              {ADMIN_NAV_ITEMS.map((item) => {
                const active = item.screen === activeScreen;
                const allowed = hasPermission(ADMIN_CONSOLE_REQUIRED_PERMISSION[item.screen]);
                return (
                  <button
                    key={item.screen}
                    type="button"
                    onClick={() => goTo(item.screen, 'none')}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm text-left ${
                      active
                        ? 'bg-surface-container text-primary font-bold'
                        : allowed
                          ? 'text-on-surface-variant hover:bg-surface-container'
                          : 'text-on-surface-variant/50 hover:bg-surface-container/60'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="material-symbols-outlined text-lg shrink-0">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {!allowed && <span className="material-symbols-outlined text-sm shrink-0">lock</span>}
                  </button>
                );
              })}

              <div className="my-2 border-t border-outline-variant/15" />

              <button
                type="button"
                onClick={() => goTo('analytics', 'push')}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-lg">workspace_premium</span>
                Scholar OS (Creators)
              </button>
              <button
                type="button"
                onClick={() => goTo('archive', 'push_back')}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-lg">auto_stories</span>
                Master Archive
              </button>
            </nav>
            <button
              type="button"
              onClick={() => void handleAdminSignOut()}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-error hover:bg-error/10"
            >
              <span className="material-symbols-outlined text-lg">logout</span>
              Admin Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0 bg-surface-container-low pb-20 lg:pb-0">
        {/* Top Utility & Admin Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-b border-outline-variant/20 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Okkhor Admin menu"
              className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>

            <button
              type="button"
              onClick={() => goTo(firstAllowedScreen ?? 'admin-panel', 'none')}
              className="font-headline font-extrabold text-base sm:text-lg text-primary tracking-tight shrink-0 whitespace-nowrap"
            >
              Okkhor Admin Panel
            </button>

            <nav className="hidden xl:flex items-center gap-1 ml-1">
              {TOP_QUICK_TABS.map((tab) => {
                const active = tab.screen === activeScreen;
                const allowed = hasPermission(ADMIN_CONSOLE_REQUIRED_PERMISSION[tab.screen]);
                return (
                  <button
                    key={tab.screen}
                    type="button"
                    onClick={() => goTo(tab.screen, 'none')}
                    className={`px-3 py-1.5 rounded-lg font-headline text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-primary/15 text-primary'
                        : allowed
                          ? 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                          : 'text-on-surface-variant/50 hover:bg-surface-container-high/50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {!allowed && <span className="material-symbols-outlined text-xs">lock</span>}
                  </button>
                );
              })}
            </nav>

            {topSearchPlaceholder && onTopSearchChange && (
              <div className="hidden md:flex items-center relative ml-1 w-56">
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
              onClick={() => void handleAdminSignOut()}
              aria-label="Sign out of Okkhor Admin Panel"
              title="Sign out of Okkhor Admin Panel"
              className="p-2 rounded-full text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
            >
              <span className="material-symbols-outlined text-xl">logout</span>
            </button>
            <div className="flex items-center gap-2.5 pl-2 border-l border-outline-variant/25 text-left">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-bold text-on-surface leading-none">{session.name}</p>
                <p className="text-[10px] text-primary font-bold mt-0.5 uppercase tracking-wider">
                  {session.role}
                </p>
              </div>
              <ScholarAvatar name={session.name} initials={session.initials} size="sm" />
            </div>
          </div>
        </header>

        {/* Admin Content or RBAC Access Restricted Gate */}
        <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {canAccessActiveScreen ? (
            children
          ) : (
            <section className="max-w-xl mx-auto my-12 p-7 sm:p-8 rounded-2xl bg-surface-container border border-outline-variant/30 shadow-xl text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-error/15 text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">lock</span>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-error">
                  Role-Based Access Restricted
                </p>
                <h1 className="font-headline text-2xl font-extrabold text-on-surface">
                  Permission Required for This Governance Console
                </h1>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  You are signed in as <strong className="text-on-surface">{session.email}</strong>{' '}
                  with the <strong className="text-primary">{session.role}</strong> role. Accessing
                  this section requires the{' '}
                  <strong className="text-on-surface">
                    {requiredPermMeta?.label ?? requiredPermission}
                  </strong>{' '}
                  permission.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {firstAllowedScreen && firstAllowedScreen !== activeScreen && (
                  <button
                    type="button"
                    onClick={() => goTo(firstAllowedScreen, 'none')}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all"
                  >
                    Go to Allowed Console
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => goTo('archive', 'push_back')}
                  className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors"
                >
                  Back to Master Archive
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/20 flex items-center justify-around gap-1 px-2">
        {MOBILE_BOTTOM_ITEMS.map((screenId) => {
          const item = ADMIN_NAV_ITEMS.find((n) => n.screen === screenId)!;
          const active = item.screen === activeScreen;
          const allowed = hasPermission(ADMIN_CONSOLE_REQUIRED_PERMISSION[item.screen]);
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => goTo(item.screen, 'none')}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg shrink-0 whitespace-nowrap ${
                active
                  ? 'text-primary'
                  : allowed
                    ? 'text-on-surface-variant'
                    : 'text-on-surface-variant/45'
              }`}
            >
              <span
                className={`material-symbols-outlined text-xl ${
                  active ? 'material-symbols-filled' : ''
                }`}
              >
                {allowed ? item.icon : 'lock'}
              </span>
              <span className="text-[10px] font-semibold">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

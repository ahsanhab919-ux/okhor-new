import React from 'react';
import { useApp } from '../../context/AppContext';
import { NotificationItem } from '../../types/okkhor';
import { ScholarAvatar } from '../ScholarAvatar';

const GROUPS: NotificationItem['group'][] = ['Today', 'Earlier This Week', 'Archive Updates'];

export const NotificationCenterScreen: React.FC = () => {
  const {
    navigate,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    signOut,
    user,
  } = useApp();

  const handleNotificationClick = (item: NotificationItem) => {
    markNotificationRead(item.id);
    navigate(item.targetScreen, {
      transition: 'push',
      episodeId: item.targetEpisodeId,
    });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col pb-20 lg:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <span
            onClick={() => navigate('archive', { transition: 'push_back' })}
            className="cursor-pointer text-xl font-extrabold font-headline tracking-tight text-on-surface"
          >
            Okkhor
          </span>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'none' })}
              className="hover:text-on-surface transition-colors"
            >
              All Episode
            </button>
            <a
              href="#scholars"
              onClick={(e) => {
                e.preventDefault();
                navigate('scholars', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              Scholars
            </a>
            <a
              href="#community"
              onClick={(e) => {
                e.preventDefault();
                navigate('community', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              Community
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('appearance-settings', { transition: 'push' })}
            aria-label="Appearance settings"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">settings</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('profile', { transition: 'push' })}
            aria-label="Profile"
          >
            <ScholarAvatar name={user.name} initials={user.avatarInitials} size="sm" />
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1360px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-low/50 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
              Archive Channels
            </p>
            <button
              type="button"
              onClick={() => navigate('home', { transition: 'none' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">dashboard</span>
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('explore', { transition: 'none' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">bookmarks</span>
              Reading List
            </button>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'none' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">description</span>
              Manuscripts
            </button>
            <button
              type="button"
              onClick={() => navigate('scholars', { transition: 'none' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">school</span>
              Scholarships
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              signOut();
              navigate('sign-in', { transition: 'push' });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-error hover:bg-error-container/30"
          >
            <span className="material-symbols-outlined text-base">logout</span>
            Logout
          </button>
        </aside>

        {/* Main Notification Feed */}
        <main className="flex-1 p-6 lg:p-10 space-y-8 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
                {unreadCount > 0 ? `${unreadCount} Unread Alerts` : 'All Caught Up'}
              </span>
              <h1 className="text-3xl font-extrabold font-headline mt-1">Notification Center</h1>
            </div>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              disabled={unreadCount === 0}
              className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold hover:bg-surface-container-highest disabled:opacity-50 self-start sm:self-auto"
            >
              Mark all as read
            </button>
          </div>

          <div className="space-y-8">
            {GROUPS.map((groupName) => {
              const items = notifications.filter((n) => n.group === groupName);
              if (items.length === 0) return null;
              return (
                <section key={groupName} className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-outline">
                    {groupName}
                  </h2>
                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleNotificationClick(item)}
                        className={`cursor-pointer p-4 sm:p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                          item.read
                            ? 'bg-surface-container border-outline-variant/25 hover:border-outline'
                            : 'bg-surface-container-high border-l-4 border-l-primary border-outline-variant/35 hover:border-primary/60'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            item.accent === 'tertiary'
                              ? 'bg-tertiary/15 text-tertiary'
                              : 'bg-primary/15 text-primary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-xl">{item.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-headline font-bold text-sm text-on-surface">
                              {item.title}
                            </h3>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-outline">{item.timestamp}</span>
                              {!item.read && (
                                <span
                                  className="w-2 h-2 rounded-full bg-primary"
                                  aria-label="Unread"
                                />
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-on-surface-variant leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-surface/95 backdrop-blur-md border-t border-outline-variant/25 h-16 px-4 flex items-center justify-around">
        <button
          type="button"
          onClick={() => navigate('home', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">home</span>
          <span className="text-[11px]">Home</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('explore', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">search</span>
          <span className="text-[11px]">Explore</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('community', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">group</span>
          <span className="text-[11px]">Community</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('profile', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">person</span>
          <span className="text-[11px]">Profile</span>
        </button>
      </nav>
    </div>
  );
};

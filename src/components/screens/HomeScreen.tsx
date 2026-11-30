import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  HOME_CONTINUE_CARDS,
  HOME_FOR_YOU_CARDS,
  IMAGES,
} from '../../data/mockArchiveData';
import { getEpisodeWatchStats } from '../../utils/watchProgress';
import { SmartImage } from '../SmartImage';
import { ThumbnailProgressOverlay } from '../ThumbnailProgressOverlay';

export const HomeScreen: React.FC = () => {
  const { navigate, user, unreadCount, episodes, watchProgress, openGlobalSearch } = useApp();
  const [searchValue, setSearchValue] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('explore', { transition: 'none', filterQuery: searchValue });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-24">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-7">
        {/* Top Greeting Bar */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              onClick={() => navigate('profile', { transition: 'push' })}
              className="flex-shrink-0 w-11 h-11 rounded-full overflow-hidden ring-2 ring-primary/40 cursor-pointer bg-surface-container-high"
            >
              <SmartImage
                src={IMAGES.scholarPortrait}
                alt="User Profile"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-on-surface-variant font-bangla">শুভ অপরাহ্ণ,</p>
              <h1 className="font-headline font-extrabold text-base sm:text-lg text-on-surface truncate">
                {user.name}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('analytics', { transition: 'push' })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/15 border border-primary/25 text-xs font-bold text-primary hover:bg-primary/25 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">terminal</span>
              <span>Scholar OS</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('library', { transition: 'push' })}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-sm text-tertiary">bookmarks</span>
              Library
            </button>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'none' })}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => navigate('notifications', { transition: 'push' })}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-full bg-surface-container-high border border-outline-variant/25 flex items-center justify-center text-on-surface hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-tertiary" />
              )}
            </button>
          </div>
        </header>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative">
          <span className="material-symbols-outlined text-xl text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search episodes, scholars, threads..."
            className="w-full pl-12 pr-28 py-3 rounded-2xl bg-surface-container border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary shadow-sm"
          />
          <button
            type="button"
            onClick={() => openGlobalSearch(searchValue)}
            title="Open Global Search Overlay (⌘K)"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-[11px] font-semibold text-on-surface-variant hover:text-primary hover:border-primary/50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>All</span>
            <kbd className="font-mono text-[10px]">⌘K</kbd>
          </button>
        </form>

        {/* Featured Daily Episode Section */}
        <section
          onClick={() =>
            navigate('episode-detail', {
              transition: 'push',
              episodeId: 'ep-quantum-revolution',
            })
          }
          className="cursor-pointer group relative rounded-2xl overflow-hidden border border-outline-variant/30 shadow-xl"
        >
          <div className="aspect-[16/10] relative">
            <SmartImage
              src={IMAGES.quantum}
              alt="Physics of Quantum Mechanics"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#10141a] via-[#10141a]/55 to-transparent" />
            <div className="absolute top-4 left-4">
              <span className="px-2.5 py-1 rounded-full bg-primary text-on-primary text-[10px] font-bold uppercase tracking-widest">
                Today&apos;s Brief
              </span>
            </div>
            <div className="absolute bottom-5 left-5 right-5 text-white space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-widest text-tertiary">
                EPISODE 01 • 12 MINS
              </span>
              <h2 className="font-headline font-extrabold text-xl sm:text-2xl leading-snug">
                Physics of Quantum Mechanics
              </h2>
              <p className="text-xs text-slate-200 line-clamp-2">
                Superposition, Bell states, and fault-tolerant cryogenic arrays explained concisely.
              </p>
            </div>
            <ThumbnailProgressOverlay
              episode={episodes.find((ep) => ep.id === 'ep-quantum-revolution')}
              watchedSeconds={watchProgress['ep-quantum-revolution']}
              showStatusTag={false}
              barHeightClass="h-1.5"
            />
          </div>
        </section>

        {/* Continue Learning (Bangla + CS) */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline font-bold text-base sm:text-lg font-bangla">
              শিখতে থাকুন <span className="text-on-surface-variant font-normal text-sm">(Continue)</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('explore', { transition: 'none' })}
              className="text-xs font-bold tracking-wider uppercase text-primary hover:underline"
            >
              VIEW ALL
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {HOME_CONTINUE_CARDS.map((card) => {
              const matchedEp = episodes.find((ep) => ep.id === card.id);
              const syncedStats = getEpisodeWatchStats(matchedEp, watchProgress[card.id]);
              const displayProgress = syncedStats.hasProgress ? syncedStats.percent : card.progress;
              return (
                <div
                  key={card.title}
                  onClick={() =>
                    navigate('episode-detail', { transition: 'push', episodeId: card.id })
                  }
                  className="cursor-pointer p-4 rounded-2xl bg-surface-container border border-outline-variant/25 hover:border-primary/45 transition-all space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 relative">
                      <SmartImage src={card.image} alt={card.title} className="w-full h-full object-cover" />
                      <ThumbnailProgressOverlay
                        episode={matchedEp}
                        watchedSeconds={watchProgress[card.id]}
                        showStatusTag={false}
                        barHeightClass="h-1"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-tertiary font-bangla">
                        {card.badge}
                      </span>
                      <h3 className="font-headline font-bold text-sm text-on-surface truncate font-bangla">
                        {card.title}
                      </h3>
                      <p className="text-[11px] text-on-surface-variant truncate font-bangla">
                        {card.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                      <span className="text-on-surface-variant">
                        {syncedStats.isCompleted ? 'Completed' : 'Progress'}
                      </span>
                      <span className={syncedStats.isCompleted ? 'text-emerald-500' : 'text-primary'}>
                        {displayProgress}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          syncedStats.isCompleted
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-primary to-tertiary'
                        }`}
                        style={{ width: `${displayProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* For You Grid */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline font-bold text-base sm:text-lg font-bangla">
              আপনার জন্য <span className="text-on-surface-variant font-normal text-sm">(For You)</span>
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {HOME_FOR_YOU_CARDS.map((card) => (
              <div
                key={card.title}
                onClick={() =>
                  navigate('episode-detail', { transition: 'push', episodeId: card.id })
                }
                className="cursor-pointer p-4 rounded-2xl bg-surface-container border border-outline-variant/25 hover:border-primary/45 transition-all space-y-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">{card.icon}</span>
                </div>
                <div>
                  <h3 className="font-headline font-bold text-sm text-on-surface">{card.title}</h3>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    {card.category} • {card.duration}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-50 bg-surface/95 backdrop-blur-md border-t border-outline-variant/25">
        <div className="max-w-2xl mx-auto h-16 px-4 flex items-center justify-around">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex flex-col items-center gap-0.5 text-primary"
          >
            <span className="material-symbols-outlined material-symbols-filled text-xl">home</span>
            <span className="text-[11px] font-bold">Home</span>
          </button>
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
              navigate('explore', { transition: 'none' });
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
          <a
            href="#profile"
            onClick={(e) => {
              e.preventDefault();
              navigate('profile', { transition: 'none' });
            }}
            className="flex flex-col items-center gap-0.5 text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-xl">person</span>
            <span className="text-[11px] font-medium">Profile</span>
          </a>
        </div>
      </nav>
    </div>
  );
};

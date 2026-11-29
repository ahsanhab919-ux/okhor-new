import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EXPLORE_COURSES } from '../../data/mockArchiveData';
import { ScholarAvatar } from '../ScholarAvatar';
import { SmartImage } from '../SmartImage';
import { ThumbnailProgressOverlay } from '../ThumbnailProgressOverlay';
import { ThumbnailStatusBadge, getEpisodeStatusBadge } from '../ThumbnailStatusBadge';

const CATEGORIES = ['All', 'Science', 'Technology', 'Health', 'Business', 'Bangla Studies', 'Saved'];
const DISCOVERY_PROMPTS = [
  'Quantum Mechanics',
  'Transformer',
  'CRISPR',
  'Robotics',
  'Computer Vision',
  'চর্যাপদ',
];

export const ExploreScreen: React.FC = () => {
  const {
    navigate,
    exploreInitialQuery,
    setExploreInitialQuery,
    recentSearches,
    addSearchHistory,
    removeSearchHistoryItem,
    clearSearchHistory,
    episodes,
    savedEpisodeIds,
    watchProgress,
    user,
    unreadCount,
  } = useApp();

  const episodeMap = useMemo(() => new Map(episodes.map((ep) => [ep.id, ep])), [episodes]);

  const [searchQuery, setSearchQuery] = useState(exploreInitialQuery);
  const [activeCategory, setActiveCategory] = useState('All');
  const [durationFilter, setDurationFilter] = useState<'All' | '<1h' | '1-3h' | '3h+'>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<
    'All' | 'Beginner' | 'Intermediate' | 'Advanced'
  >('All');
  const [ratingFilter, setRatingFilter] = useState<'All' | '4.8+'>('All');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastRecordedRef = useRef<string>(exploreInitialQuery.trim().toLowerCase());

  useEffect(() => {
    setSearchQuery(exploreInitialQuery);
    lastRecordedRef.current = exploreInitialQuery.trim().toLowerCase();
  }, [exploreInitialQuery]);

  // Record a query automatically after the user pauses typing
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return;
    const normalized = trimmed.toLowerCase();
    if (normalized === lastRecordedRef.current) return;

    const timer = window.setTimeout(() => {
      lastRecordedRef.current = normalized;
      addSearchHistory(trimmed);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [searchQuery, addSearchHistory]);

  const recordNow = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 2) return;
    lastRecordedRef.current = trimmed.toLowerCase();
    addSearchHistory(trimmed);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordNow(searchQuery);
  };

  const handleSelectRecentSearch = (term: string) => {
    setSearchQuery(term);
    setExploreInitialQuery(term);
    recordNow(term);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setExploreInitialQuery('');
    lastRecordedRef.current = '';
    inputRef.current?.focus();
  };

  const handleOpenEpisode = (episodeId: string) => {
    recordNow(searchQuery);
    navigate('episode-detail', { transition: 'push', episodeId });
  };

  const episodeById = useMemo(() => {
    const map = new Map(episodes.map((ep) => [ep.id, ep]));
    return map;
  }, [episodes]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXPLORE_COURSES.filter((course) => {
      const catOk =
        activeCategory === 'All' ||
        (activeCategory === 'Saved' && savedEpisodeIds.includes(course.id)) ||
        course.category === activeCategory;
      const durOk = durationFilter === 'All' || course.durationBucket === durationFilter;
      const diffOk = difficultyFilter === 'All' || course.difficulty === difficultyFilter;
      const rateOk = ratingFilter === 'All' || course.rating >= 4.8;
      const linkedEpisode = episodeById.get(course.id);
      const queryOk =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.difficulty.toLowerCase().includes(q) ||
        Boolean(
          linkedEpisode &&
            (linkedEpisode.discipline.toLowerCase().includes(q) ||
              linkedEpisode.authors.toLowerCase().includes(q) ||
              linkedEpisode.summary.toLowerCase().includes(q))
        );
      return catOk && durOk && diffOk && rateOk && queryOk;
    });
  }, [
    searchQuery,
    activeCategory,
    durationFilter,
    difficultyFilter,
    ratingFilter,
    savedEpisodeIds,
    episodeById,
  ]);

  const matchingArchiveEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const courseIds = new Set(filteredCourses.map((c) => c.id));
    return episodes
      .filter((ep) => {
        if (courseIds.has(ep.id)) return false;
        const catOk =
          activeCategory === 'All' ||
          (activeCategory === 'Saved' && savedEpisodeIds.includes(ep.id)) ||
          ep.category.toLowerCase().includes(activeCategory.toLowerCase()) ||
          ep.discipline.toLowerCase().includes(activeCategory.toLowerCase());
        const diffOk = difficultyFilter === 'All' || ep.difficulty === difficultyFilter;
        const rateOk = ratingFilter === 'All' || ep.rating >= 4.8;
        const queryOk =
          ep.title.toLowerCase().includes(q) ||
          (ep.subtitle ?? '').toLowerCase().includes(q) ||
          ep.discipline.toLowerCase().includes(q) ||
          ep.category.toLowerCase().includes(q) ||
          ep.authors.toLowerCase().includes(q) ||
          ep.summary.toLowerCase().includes(q);
        return catOk && diffOk && rateOk && queryOk;
      })
      .slice(0, 6);
  }, [searchQuery, filteredCourses, episodes, activeCategory, savedEpisodeIds, difficultyFilter, ratingFilter]);

  const hasActiveQuery = searchQuery.trim().length > 0;
  const totalResults = filteredCourses.length + matchingArchiveEpisodes.length;

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div
            onClick={() => navigate('archive', { transition: 'push_back' })}
            className="cursor-pointer text-xl font-extrabold font-headline tracking-tight text-on-surface flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>Okkhor</span>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-primary hidden sm:inline">
              Explore
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('notifications', { transition: 'push' })}
              aria-label="Notifications"
              className="relative p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('profile', { transition: 'push' })}
              aria-label="Profile"
            >
              <ScholarAvatar name={user.name} initials={user.avatarInitials} size="sm" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <span className="material-symbols-outlined text-xl text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              ref={inputRef}
              type="text"
              value={searchValueOrEmpty(searchQuery)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses, disciplines, scholars..."
              aria-label="Search courses, disciplines, and scholars"
              className="w-full pl-12 pr-10 py-3 rounded-2xl bg-surface-container border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 py-3 rounded-2xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Recent Searches Section */}
        <section
          aria-labelledby="recent-searches-heading"
          className="p-4 rounded-2xl bg-surface-container/60 border border-outline-variant/20 space-y-3"
        >
          <div className="flex items-center justify-between gap-4">
            <h2
              id="recent-searches-heading"
              className="font-headline font-bold text-sm text-on-surface flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-base text-primary">history</span>
              <span>Recent Searches</span>
              {recentSearches.length > 0 && (
                <span className="text-xs font-normal text-on-surface-variant tabular-nums">
                  · {recentSearches.length}
                </span>
              )}
            </h2>
            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={clearSearchHistory}
                className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          {recentSearches.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {recentSearches.map((term) => {
                const isActive = searchQuery.trim().toLowerCase() === term.toLowerCase();
                return (
                  <div
                    key={term}
                    className={`inline-flex items-center rounded-lg border transition-colors ${
                      isActive
                        ? 'bg-primary/12 border-primary/50'
                        : 'bg-surface-container border-outline-variant/25 hover:border-primary/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectRecentSearch(term)}
                      className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                        isActive ? 'text-primary font-semibold' : 'text-on-surface hover:text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm text-on-surface-variant">
                        history
                      </span>
                      <span className="truncate max-w-[180px]">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSearchHistoryItem(term)}
                      aria-label={`Remove ${term} from recent searches`}
                      className="px-2 py-1.5 text-on-surface-variant hover:text-on-surface border-l border-outline-variant/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-on-surface-variant">
                Your recent queries appear here for quick return. Try a topic to begin:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {DISCOVERY_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSelectRecentSearch(prompt)}
                    className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant/25 hover:border-primary/40 text-xs font-medium text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">trending_up</span>
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                activeCategory === cat
                  ? 'bg-primary text-on-primary shadow'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface border border-outline-variant/25'
              }`}
            >
              {cat}
              {cat === 'Saved' && savedEpisodeIds.length > 0 ? ` (${savedEpisodeIds.length})` : ''}
            </button>
          ))}
        </div>

        {/* Filter Selects */}
        <div className="grid grid-cols-3 gap-3">
          <select
            aria-label="Filter by Duration"
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value as typeof durationFilter)}
            className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="All">Duration: All</option>
            <option value="<1h">&lt; 1 hour</option>
            <option value="1-3h">1 – 3 hours</option>
            <option value="3h+">3+ hours</option>
          </select>

          <select
            aria-label="Filter by Difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
            className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="All">Difficulty: All</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            aria-label="Filter by Ratings"
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value as typeof ratingFilter)}
            className="px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="All">Ratings: All</option>
            <option value="4.8+">4.8★ &amp; above</option>
          </select>
        </div>

        {/* Result Summary */}
        <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
          <span>
            {filteredCourses.length} learning path{filteredCourses.length === 1 ? '' : 's'}
            {matchingArchiveEpisodes.length > 0 &&
              ` · ${matchingArchiveEpisodes.length} archive episode${matchingArchiveEpisodes.length === 1 ? '' : 's'}`}
            {hasActiveQuery ? ` for “${searchQuery.trim()}”` : ''}
          </span>
          {(hasActiveQuery ||
            activeCategory !== 'All' ||
            durationFilter !== 'All' ||
            difficultyFilter !== 'All' ||
            ratingFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setDurationFilter('All');
                setDifficultyFilter('All');
                setRatingFilter('All');
                handleClearSearch();
              }}
              className="font-semibold text-primary hover:underline whitespace-nowrap"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Course Cards & Archive Matches */}
        {totalResults === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-container border border-outline-variant/25 text-center space-y-2">
            <p className="font-headline font-bold text-sm">
              No learning paths or archive episodes match these filters
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setDurationFilter('All');
                setDifficultyFilter('All');
                setRatingFilter('All');
                handleClearSearch();
              }}
              className="text-xs font-bold text-primary hover:underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {filteredCourses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {filteredCourses.map((course) => (
                  <div
                    key={course.id + course.title}
                    onClick={() => handleOpenEpisode(course.id)}
                    className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all shadow-md flex flex-col"
                  >
                    <div className="aspect-[16/10] overflow-hidden relative">
                      <SmartImage
                        src={course.image}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-5rem)]">
                        <span className="px-2.5 py-0.5 rounded-full bg-black/75 text-[10px] font-bold text-white uppercase tracking-wider">
                          {course.category}
                        </span>
                        {(() => {
                          const courseBadge = getEpisodeStatusBadge(episodeMap.get(course.id));
                          return courseBadge ? (
                            <ThumbnailStatusBadge
                              status={courseBadge.status}
                              releaseWindow={courseBadge.releaseWindow}
                            />
                          ) : null;
                        })()}
                      </div>
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold text-amber-300 flex items-center gap-0.5 tabular-nums">
                        ★ {course.rating.toFixed(1)}
                      </span>
                      <ThumbnailProgressOverlay
                        episode={episodeMap.get(course.id)}
                        watchedSeconds={watchProgress[course.id]}
                        statusPosition="bottom-left"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors font-bangla">
                          {course.title}
                        </h3>
                      </div>
                      <div className="flex items-center justify-between text-xs text-on-surface-variant pt-2 border-t border-outline-variant/20 tabular-nums">
                        <span>
                          {course.lessons} lessons · {course.duration}
                        </span>
                        <span className="font-semibold text-[11px]">{course.difficulty}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {matchingArchiveEpisodes.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline font-bold text-sm text-on-surface">
                    Matching Archive Episodes
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      recordNow(searchQuery);
                      navigate('archive', { transition: 'none' });
                    }}
                    className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                  >
                    Browse full archive
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchingArchiveEpisodes.map((ep) => (
                    <div
                      key={ep.id}
                      onClick={() => handleOpenEpisode(ep.id)}
                      className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all flex flex-col"
                    >
                      <div className="aspect-[16/9] overflow-hidden relative bg-surface-container-high">
                        <SmartImage
                          src={ep.image}
                          alt={ep.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent" />
                        {(() => {
                          const epBadge = getEpisodeStatusBadge(ep);
                          return epBadge ? (
                            <div className="absolute top-3 left-3 z-10">
                              <ThumbnailStatusBadge
                                status={epBadge.status}
                                releaseWindow={epBadge.releaseWindow}
                                showReleaseWindow
                              />
                            </div>
                          ) : null;
                        })()}
                        <span className="absolute bottom-2.5 left-3 text-[11px] font-medium text-white/90">
                          {ep.discipline}
                        </span>
                        <ThumbnailProgressOverlay
                          episode={ep}
                          watchedSeconds={watchProgress[ep.id]}
                          statusPosition="bottom-right"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant tabular-nums">
                            <span>{ep.episodeCode}</span>
                            <span aria-hidden="true">·</span>
                            <span>{ep.duration}</span>
                            <span aria-hidden="true">·</span>
                            <span>★ {ep.rating.toFixed(1)}</span>
                          </div>
                          <h3 className="font-headline font-bold text-sm text-on-surface group-hover:text-primary transition-colors line-clamp-2 font-bangla">
                            {ep.title}
                          </h3>
                        </div>
                        <p className="text-xs text-on-surface-variant truncate">{ep.authors}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-50 bg-surface/95 backdrop-blur-md border-t border-outline-variant/25">
        <div className="max-w-3xl mx-auto h-16 px-4 flex items-center justify-around">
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
          <button type="button" className="flex flex-col items-center gap-0.5 text-primary">
            <span className="material-symbols-outlined material-symbols-filled text-xl">
              search
            </span>
            <span className="text-[11px] font-bold">Explore</span>
          </button>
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

function searchValueOrEmpty(value: string): string {
  return value ?? '';
}

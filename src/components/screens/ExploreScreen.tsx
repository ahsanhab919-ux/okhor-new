import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EXPLORE_COURSES } from '../../data/mockArchiveData';
import { ScholarAvatar } from '../ScholarAvatar';
import { SmartImage } from '../SmartImage';

const CATEGORIES = ['All', 'Science', 'Technology', 'Health', 'Business', 'Bangla Studies', 'Saved'];

export const ExploreScreen: React.FC = () => {
  const {
    navigate,
    exploreInitialQuery,
    savedEpisodeIds,
    user,
    unreadCount,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState(exploreInitialQuery);
  const [activeCategory, setActiveCategory] = useState('All');
  const [durationFilter, setDurationFilter] = useState<'All' | '<1h' | '1-3h' | '3h+'>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<
    'All' | 'Beginner' | 'Intermediate' | 'Advanced'
  >('All');
  const [ratingFilter, setRatingFilter] = useState<'All' | '4.8+'>('All');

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
      const queryOk =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.difficulty.toLowerCase().includes(q);
      return catOk && durOk && diffOk && rateOk && queryOk;
    });
  }, [searchQuery, activeCategory, durationFilter, difficultyFilter, ratingFilter, savedEpisodeIds]);

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div
            onClick={() => navigate('archive', { transition: 'push_back' })}
            className="cursor-pointer text-xl font-extrabold font-headline tracking-tight text-on-surface flex items-center gap-2"
          >
            <span>Okkhor</span>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-primary hidden sm:inline">
              Explore
            </span>
          </div>

          <div className="flex items-center gap-2">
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
        <div className="relative">
          <span className="material-symbols-outlined text-xl text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            value={searchValueOrEmpty(searchQuery)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search courses, paths..."
            className="w-full pl-12 pr-4 py-3 rounded-2xl bg-surface-container border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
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

        {/* Course Cards */}
        {filteredCourses.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-container border border-outline-variant/25 text-center space-y-2">
            <p className="font-headline font-bold text-sm">No learning paths match these filters</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setDurationFilter('All');
                setDifficultyFilter('All');
                setRatingFilter('All');
                setSearchQuery('');
              }}
              className="text-xs font-bold text-primary hover:underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {filteredCourses.map((course) => (
              <div
                key={course.id + course.title}
                onClick={() =>
                  navigate('episode-detail', { transition: 'push', episodeId: course.id })
                }
                className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all shadow-md flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden relative">
                  <SmartImage
                    src={course.image}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/75 text-[10px] font-bold text-white uppercase tracking-wider">
                    {course.category}
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold text-amber-300 flex items-center gap-0.5">
                    ★ {course.rating.toFixed(1)}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-headline font-bold text-base text-on-surface group-hover:text-primary transition-colors font-bangla">
                      {course.title}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between text-xs text-on-surface-variant pt-2 border-t border-outline-variant/20">
                    <span>
                      {course.lessons} lessons • {course.duration}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-surface-container-high font-semibold text-[11px]">
                      {course.difficulty}
                    </span>
                  </div>
                </div>
              </div>
            ))}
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

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CommunityThread, Episode, Scholar } from '../types/okkhor';
import { ScholarAvatar } from './ScholarAvatar';
import { SmartImage } from './SmartImage';

type SearchScopeTab = 'all' | 'episodes' | 'scholars' | 'threads';

type RankedResult =
  | { kind: 'episode'; score: number; item: Episode }
  | { kind: 'scholar'; score: number; item: Scholar }
  | { kind: 'thread'; score: number; item: CommunityThread };

const SUGGESTED_TOPICS = [
  'Quantum',
  'Vellum',
  'বাংলা সাহিত্য',
  'Paleography',
  'Neuroplasticity',
  'Robotics',
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"], [role="textbox"]'));
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const clean = query.trim();
  if (!clean) return <>{text}</>;
  const tokens = clean
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 4);
  if (tokens.length === 0) {
    const regex = new RegExp(`(${escapeRegExp(clean)})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, idx) =>
          part.toLowerCase() === clean.toLowerCase() ? (
            <mark
              key={idx}
              className="bg-primary/20 text-primary rounded px-0.5 font-semibold"
            >
              {part}
            </mark>
          ) : (
            <React.Fragment key={idx}>{part}</React.Fragment>
          )
        )}
      </>
    );
  }
  const regex = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(regex);
  const tokenSet = new Set(tokens.map((t) => t.toLowerCase()));
  return (
    <>
      {parts.map((part, idx) =>
        tokenSet.has(part.toLowerCase()) ? (
          <mark
            key={idx}
            className="bg-primary/20 text-primary rounded px-0.5 font-semibold"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

function scoreEpisode(ep: Episode, rawQuery: string): number {
  const q = rawQuery.toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const title = ep.title.toLowerCase();
  const subtitle = (ep.subtitle ?? '').toLowerCase();
  const code = ep.episodeCode.toLowerCase();
  const discipline = `${ep.discipline} ${ep.category}`.toLowerCase();
  const authors = ep.authors.toLowerCase();
  const body = `${ep.summary} ${ep.keyTakeaways.join(' ')} ${ep.sections
    .map((s) => `${s.heading} ${s.banglaNote ?? ''}`)
    .join(' ')}`.toLowerCase();

  let score = 0;
  if (title === q || code === q) score += 120;
  else if (title.startsWith(q)) score += 90;
  else if (title.includes(q)) score += 70;
  if (subtitle.includes(q)) score += 45;
  if (code.includes(q)) score += 60;
  if (discipline.includes(q)) score += 40;
  if (authors.includes(q)) score += 38;
  if (body.includes(q)) score += 22;

  if (tokens.length > 1) {
    const combined = `${title} ${subtitle} ${code} ${discipline} ${authors} ${body}`;
    const allMatch = tokens.every((t) => combined.includes(t));
    if (allMatch) score += 35;
  }

  return score;
}

function scoreScholar(scholar: Scholar, rawQuery: string): number {
  const q = rawQuery.toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const name = scholar.name.toLowerCase();
  const role = scholar.role.toLowerCase();
  const institution = scholar.institution.toLowerCase();
  const discipline = scholar.discipline.toLowerCase();
  const expertise = scholar.expertise.join(' ').toLowerCase();
  const bio = scholar.bio.toLowerCase();

  let score = 0;
  if (name === q) score += 120;
  else if (name.startsWith(q)) score += 95;
  else if (name.includes(q)) score += 75;
  if (discipline.includes(q)) score += 48;
  if (expertise.includes(q)) score += 46;
  if (institution.includes(q)) score += 40;
  if (role.includes(q)) score += 32;
  if (bio.includes(q)) score += 20;

  if (tokens.length > 1) {
    const combined = `${name} ${role} ${institution} ${discipline} ${expertise} ${bio}`;
    if (tokens.every((t) => combined.includes(t))) score += 35;
  }

  return score;
}

function scoreThread(thread: CommunityThread, rawQuery: string): number {
  const q = rawQuery.toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const title = thread.title.toLowerCase();
  const category = thread.category.toLowerCase();
  const tags = thread.tags.join(' ').toLowerCase();
  const author = `${thread.author} ${thread.authorRole}`.toLowerCase();
  const body = `${thread.excerpt} ${thread.body} ${thread.replies
    .map((r) => r.content)
    .join(' ')}`.toLowerCase();

  let score = 0;
  if (title === q) score += 120;
  else if (title.startsWith(q)) score += 88;
  else if (title.includes(q)) score += 70;
  if (tags.includes(q)) score += 50;
  if (category.includes(q)) score += 46;
  if (author.includes(q)) score += 36;
  if (body.includes(q)) score += 24;

  if (tokens.length > 1) {
    const combined = `${title} ${category} ${tags} ${author} ${body}`;
    if (tokens.every((t) => combined.includes(t))) score += 35;
  }

  return score;
}

export const GlobalSearchOverlay: React.FC = () => {
  const {
    globalSearchOpen,
    globalSearchInitialQuery,
    openGlobalSearch,
    closeGlobalSearch,
    toggleGlobalSearch,
    episodes,
    scholars,
    threads,
    savedEpisodeIds,
    toggleSaveEpisode,
    recentSearches,
    addSearchHistory,
    removeSearchHistoryItem,
    clearSearchHistory,
    navigate,
    openPlayer,
    closePlayer,
    playerState,
    setArchiveRouteParams,
  } = useApp();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScopeTab>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Sync query when opened with an initial query and focus input immediately
  useEffect(() => {
    if (globalSearchOpen) {
      if (globalSearchInitialQuery) {
        setQuery(globalSearchInitialQuery);
      }
      setActiveIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [globalSearchOpen, globalSearchInitialQuery]);

  // Global hotkeys: Cmd/Ctrl+K anywhere, '/' outside inputs
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggleGlobalSearch();
        return;
      }

      if (
        !globalSearchOpen &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.shiftKey &&
        event.key === '/' &&
        !isEditableElement(event.target) &&
        !(playerState.open && (playerState.mode === 'video' || playerState.mode === 'audio'))
      ) {
        event.preventDefault();
        openGlobalSearch();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [globalSearchOpen, openGlobalSearch, toggleGlobalSearch, playerState.open, playerState.mode]);

  const trimmedQuery = query.trim();

  // Compute ranked results across Episodes, Scholars, and Community Threads
  const searchBuckets = useMemo(() => {
    if (!trimmedQuery) {
      const featuredEpisodes = [
        ...episodes.filter((ep) => ep.isFeatured || ep.isLatest),
        ...episodes.filter((ep) => !ep.isFeatured && !ep.isLatest),
      ].slice(0, 4);
      const featuredScholars = [
        ...scholars.filter((s) => s.isFeatured),
        ...scholars.filter((s) => !s.isFeatured),
      ].slice(0, 3);
      const topThreads = [...threads].sort((a, b) => b.likes - a.likes).slice(0, 3);
      return {
        episodes: featuredEpisodes.map((item) => ({ kind: 'episode' as const, score: 1, item })),
        scholars: featuredScholars.map((item) => ({ kind: 'scholar' as const, score: 1, item })),
        threads: topThreads.map((item) => ({ kind: 'thread' as const, score: 1, item })),
      };
    }

    const matchedEpisodes = episodes
      .map((item) => ({ kind: 'episode' as const, score: scoreEpisode(item, trimmedQuery), item }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    const matchedScholars = scholars
      .map((item) => ({ kind: 'scholar' as const, score: scoreScholar(item, trimmedQuery), item }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const matchedThreads = threads
      .map((item) => ({ kind: 'thread' as const, score: scoreThread(item, trimmedQuery), item }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    return {
      episodes: matchedEpisodes,
      scholars: matchedScholars,
      threads: matchedThreads,
    };
  }, [episodes, scholars, threads, trimmedQuery]);

  const visibleResults = useMemo<RankedResult[]>(() => {
    if (scope === 'episodes') return searchBuckets.episodes;
    if (scope === 'scholars') return searchBuckets.scholars;
    if (scope === 'threads') return searchBuckets.threads;
    return [...searchBuckets.episodes, ...searchBuckets.scholars, ...searchBuckets.threads];
  }, [scope, searchBuckets]);

  const totalCounts = useMemo(
    () => ({
      all:
        searchBuckets.episodes.length +
        searchBuckets.scholars.length +
        searchBuckets.threads.length,
      episodes: searchBuckets.episodes.length,
      scholars: searchBuckets.scholars.length,
      threads: searchBuckets.threads.length,
    }),
    [searchBuckets]
  );

  // Keep activeIndex in bounds whenever filter or query changes
  useEffect(() => {
    setActiveIndex((prev) => {
      if (visibleResults.length === 0) return 0;
      return Math.min(prev, visibleResults.length - 1);
    });
  }, [visibleResults.length, scope, trimmedQuery]);

  // Keep keyboard-selected row visible in scroll viewport
  useEffect(() => {
    if (!globalSearchOpen) return;
    const node = resultRefs.current[activeIndex];
    if (node) {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, globalSearchOpen]);

  const selectResult = useCallback(
    (entry: RankedResult) => {
      if (trimmedQuery.length >= 2) {
        addSearchHistory(trimmedQuery);
      }
      if (playerState.open) {
        closePlayer();
      }
      closeGlobalSearch();

      if (entry.kind === 'episode') {
        navigate('episode-detail', {
          transition: 'push',
          episodeId: entry.item.id,
        });
      } else if (entry.kind === 'scholar') {
        navigate('scholars', {
          transition: 'push',
          scholarId: entry.item.id,
        });
      } else {
        navigate('community', {
          transition: 'push',
          threadId: entry.item.id,
        });
      }
    },
    [trimmedQuery, addSearchHistory, playerState.open, closePlayer, closeGlobalSearch, navigate]
  );

  const handleModalKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeGlobalSearch();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (visibleResults.length > 0) {
        setActiveIndex((prev) => (prev + 1) % visibleResults.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (visibleResults.length > 0) {
        setActiveIndex((prev) => (prev - 1 + visibleResults.length) % visibleResults.length);
      }
      return;
    }

    if (event.key === 'Enter' && visibleResults[activeIndex]) {
      event.preventDefault();
      selectResult(visibleResults[activeIndex]);
      return;
    }

    if (event.altKey) {
      if (event.key === '1') {
        event.preventDefault();
        setScope('all');
      } else if (event.key === '2') {
        event.preventDefault();
        setScope('episodes');
      } else if (event.key === '3') {
        event.preventDefault();
        setScope('scholars');
      } else if (event.key === '4') {
        event.preventDefault();
        setScope('threads');
      }
    }
  };

  const handleDeepArchiveSearch = () => {
    if (trimmedQuery.length >= 2) {
      addSearchHistory(trimmedQuery);
    }
    setArchiveRouteParams({ q: trimmedQuery, filter: 'All' });
    closeGlobalSearch();
    navigate('archive', { transition: 'push' });
  };

  // Pre-calculate global indices for keyboard selection across grouped sections
  const episodeStartIndex = 0;
  const scholarStartIndex = scope === 'all' ? searchBuckets.episodes.length : 0;
  const threadStartIndex =
    scope === 'all' ? searchBuckets.episodes.length + searchBuckets.scholars.length : 0;

  return (
    <>
      {/* Persistent Mobile Quick Search Trigger (compact FAB above bottom navigation) */}
      {!globalSearchOpen && (
        <button
          type="button"
          onClick={() => openGlobalSearch()}
          aria-label="Open global search"
          className="fixed bottom-20 right-4 z-[110] md:hidden w-12 h-12 rounded-2xl bg-primary text-on-primary shadow-xl flex items-center justify-center hover:opacity-95 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <span className="material-symbols-outlined text-xl">search</span>
        </button>
      )}

      {/* Global Search Command Overlay */}
      {globalSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global Okkhor Platform Search"
          onClick={closeGlobalSearch}
          onKeyDown={handleModalKeyDown}
          className="fixed inset-0 z-[158] flex items-start justify-center bg-black/70 backdrop-blur-sm px-3 sm:px-6 pt-8 sm:pt-16 pb-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl bg-surface-container border border-outline-variant/35 shadow-2xl overflow-hidden flex flex-col max-h-[82vh] animate-okkhor-fade-in"
          >
            {/* Search Input Bar */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-outline-variant/20 bg-surface-container-low flex items-center gap-3">
              <span
                className="material-symbols-outlined text-xl text-primary shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search episodes, scholars, disciplines, or community threads..."
                aria-label="Search across episodes, scholars, and community threads"
                className="flex-1 bg-transparent text-sm sm:text-base text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none font-bangla"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors shrink-0"
                >
                  <span className="material-symbols-outlined text-lg">backspace</span>
                </button>
              )}
              <button
                type="button"
                onClick={closeGlobalSearch}
                aria-label="Close global search"
                className="px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant/35 text-[11px] font-mono font-bold text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
              >
                ESC
              </button>
            </div>

            {/* Interactive Scope Filter Bar */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-outline-variant/20 flex items-center justify-between gap-3 overflow-x-auto">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/20"
                role="tablist"
                aria-label="Filter search results by category"
              >
                {(
                  [
                    { id: 'all', label: 'All', count: totalCounts.all },
                    { id: 'episodes', label: 'Episodes', count: totalCounts.episodes },
                    { id: 'scholars', label: 'Scholars', count: totalCounts.scholars },
                    { id: 'threads', label: 'Community Threads', count: totalCounts.threads },
                  ] as const
                ).map((tab) => {
                  const active = scope === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setScope(tab.id);
                        setActiveIndex(0);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          active ? 'text-on-primary/85' : 'text-on-surface-variant/80'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {trimmedQuery && (
                <button
                  type="button"
                  onClick={handleDeepArchiveSearch}
                  className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Full Archive Filter</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-outline-variant/15">
              {/* Zero-Query Discovery Controls: Recent Searches + Suggested Topics */}
              {!trimmedQuery && (
                <div className="px-4 sm:px-5 py-3.5 space-y-3 bg-surface-container-low/40">
                  {recentSearches.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-on-surface-variant">
                          Recent Searches
                        </span>
                        <button
                          type="button"
                          onClick={clearSearchHistory}
                          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.slice(0, 6).map((term) => (
                          <div
                            key={term}
                            className="inline-flex items-center rounded-lg bg-surface-container border border-outline-variant/25 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setQuery(term);
                                setActiveIndex(0);
                                inputRef.current?.focus();
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-on-surface hover:text-primary transition-colors font-bangla"
                            >
                              {term}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSearchHistoryItem(term)}
                              aria-label={`Remove ${term} from recent searches`}
                              className="px-1.5 py-1 text-on-surface-variant hover:text-error transition-colors"
                            >
                              <span className="material-symbols-outlined text-xs">close</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-on-surface-variant block">
                      Explore Disciplines &amp; Topics
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            setQuery(topic);
                            setActiveIndex(0);
                            inputRef.current?.focus();
                          }}
                          className="px-3 py-1 rounded-lg bg-surface-container-high border border-outline-variant/25 text-xs font-medium text-on-surface-variant hover:text-on-surface hover:border-primary/50 transition-colors font-bangla whitespace-nowrap shrink-0"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {visibleResults.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-container-high text-on-surface-variant flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl">manage_search</span>
                  </div>
                  <div className="space-y-1">
                    <p className="font-headline font-bold text-base text-on-surface">
                      No direct matches for &ldquo;{trimmedQuery}&rdquo;
                    </p>
                    <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                      Try searching by scholar surname, discipline, episode code, or explore the full archival library.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleDeepArchiveSearch}
                      className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                    >
                      Search Master Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeGlobalSearch();
                        navigate('scholars', { transition: 'push' });
                      }}
                      className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-on-surface hover:border-primary transition-colors whitespace-nowrap shrink-0"
                    >
                      Browse Scholars
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeGlobalSearch();
                        navigate('create-thread', { transition: 'slide_up' });
                      }}
                      className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-on-surface hover:border-primary transition-colors whitespace-nowrap shrink-0"
                    >
                      Start Discussion Thread
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Episodes Group */}
                  {(scope === 'all' || scope === 'episodes') &&
                    searchBuckets.episodes.length > 0 && (
                      <section className="py-2" aria-label="Episodes">
                        <div className="px-4 sm:px-5 py-1.5 flex items-center justify-between">
                          <h3 className="text-xs font-semibold text-on-surface-variant">
                            {trimmedQuery ? 'Episodes & Monographs' : 'Featured Episodes'}
                          </h3>
                          <span className="text-xs text-on-surface-variant tabular-nums">
                            {searchBuckets.episodes.length}{' '}
                            {searchBuckets.episodes.length === 1 ? 'result' : 'results'}
                          </span>
                        </div>
                        <div className="px-2 sm:px-3 space-y-0.5">
                          {searchBuckets.episodes.map((entry, idx) => {
                            const globalIdx = episodeStartIndex + idx;
                            const isActive = activeIndex === globalIdx;
                            const ep = entry.item;
                            const isSaved = savedEpisodeIds.includes(ep.id);

                            return (
                              <div
                                key={ep.id}
                                className={`group rounded-xl flex items-center gap-2 pr-2 transition-colors ${
                                  isActive
                                    ? 'bg-primary/12 text-on-surface'
                                    : 'hover:bg-surface-container-high/70'
                                }`}
                              >
                                <button
                                  ref={(el) => {
                                    resultRefs.current[globalIdx] = el;
                                  }}
                                  type="button"
                                  onMouseEnter={() => setActiveIndex(globalIdx)}
                                  onClick={() => selectResult(entry)}
                                  className="flex-1 min-w-0 flex items-center gap-3 px-2.5 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                                >
                                  <div className="w-14 h-10 rounded-lg overflow-hidden bg-surface-container-high shrink-0 border border-outline-variant/20">
                                    <SmartImage
                                      src={ep.image}
                                      alt={ep.title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-on-surface truncate">
                                      <HighlightMatch text={ep.title} query={trimmedQuery} />
                                    </p>
                                    <div className="flex items-center gap-1.5 text-xs text-on-surface-variant truncate mt-0.5 tabular-nums">
                                      <span className="font-mono text-[11px] text-primary font-semibold">
                                        {ep.episodeCode}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate">
                                        <HighlightMatch text={ep.discipline} query={trimmedQuery} />
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="shrink-0">{ep.duration}</span>
                                      <span aria-hidden="true" className="hidden sm:inline">
                                        ·
                                      </span>
                                      <span className="hidden sm:inline truncate">
                                        <HighlightMatch text={ep.authors} query={trimmedQuery} />
                                      </span>
                                    </div>
                                  </div>
                                </button>

                                {/* Direct Quick Actions */}
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (trimmedQuery.length >= 2) addSearchHistory(trimmedQuery);
                                      closeGlobalSearch();
                                      openPlayer('video', ep.id);
                                    }}
                                    title={`Play ${ep.title}`}
                                    aria-label={`Play ${ep.title}`}
                                    className="w-8 h-8 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container flex items-center justify-center transition-colors"
                                  >
                                    <span className="material-symbols-outlined text-lg">
                                      play_circle
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleSaveEpisode(ep.id);
                                    }}
                                    title={isSaved ? 'Remove from Saved Library' : 'Save Episode'}
                                    aria-label={isSaved ? `Unsave ${ep.title}` : `Save ${ep.title}`}
                                    className={`w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center transition-colors ${
                                      isSaved
                                        ? 'text-tertiary'
                                        : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                  >
                                    <span className="material-symbols-outlined text-lg">
                                      {isSaved ? 'bookmark_added' : 'bookmark_border'}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}

                  {/* Scholars Group */}
                  {(scope === 'all' || scope === 'scholars') &&
                    searchBuckets.scholars.length > 0 && (
                      <section className="py-2" aria-label="Scholars">
                        <div className="px-4 sm:px-5 py-1.5 flex items-center justify-between">
                          <h3 className="text-xs font-semibold text-on-surface-variant">
                            {trimmedQuery ? 'Scholars & Fellows' : 'Distinguished Scholars'}
                          </h3>
                          <span className="text-xs text-on-surface-variant tabular-nums">
                            {searchBuckets.scholars.length}{' '}
                            {searchBuckets.scholars.length === 1 ? 'result' : 'results'}
                          </span>
                        </div>
                        <div className="px-2 sm:px-3 space-y-0.5">
                          {searchBuckets.scholars.map((entry, idx) => {
                            const globalIdx = scholarStartIndex + idx;
                            const isActive = activeIndex === globalIdx;
                            const scholar = entry.item;

                            return (
                              <button
                                key={scholar.id}
                                ref={(el) => {
                                  resultRefs.current[globalIdx] = el;
                                }}
                                type="button"
                                onMouseEnter={() => setActiveIndex(globalIdx)}
                                onClick={() => selectResult(entry)}
                                className={`w-full rounded-xl flex items-center gap-3 px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                  isActive
                                    ? 'bg-primary/12 text-on-surface'
                                    : 'hover:bg-surface-container-high/70'
                                }`}
                              >
                                <ScholarAvatar
                                  name={scholar.name}
                                  initials={scholar.initials}
                                  image={scholar.image}
                                  size="sm"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-on-surface truncate">
                                    <HighlightMatch text={scholar.name} query={trimmedQuery} />
                                  </p>
                                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant truncate mt-0.5 tabular-nums">
                                    <span className="truncate">
                                      <HighlightMatch text={scholar.role} query={trimmedQuery} />
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">
                                      <HighlightMatch
                                        text={scholar.institution}
                                        query={trimmedQuery}
                                      />
                                    </span>
                                    <span aria-hidden="true" className="hidden sm:inline">
                                      ·
                                    </span>
                                    <span className="hidden sm:inline shrink-0">
                                      {scholar.publications} papers
                                    </span>
                                  </div>
                                </div>
                                <span className="text-xs font-medium text-on-surface-variant hidden sm:inline shrink-0 tabular-nums">
                                  {scholar.citations} citations
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}

                  {/* Community Threads Group */}
                  {(scope === 'all' || scope === 'threads') &&
                    searchBuckets.threads.length > 0 && (
                      <section className="py-2" aria-label="Community Threads">
                        <div className="px-4 sm:px-5 py-1.5 flex items-center justify-between">
                          <h3 className="text-xs font-semibold text-on-surface-variant">
                            {trimmedQuery ? 'Community Threads' : 'Active Peer Discussions'}
                          </h3>
                          <span className="text-xs text-on-surface-variant tabular-nums">
                            {searchBuckets.threads.length}{' '}
                            {searchBuckets.threads.length === 1 ? 'result' : 'results'}
                          </span>
                        </div>
                        <div className="px-2 sm:px-3 space-y-0.5">
                          {searchBuckets.threads.map((entry, idx) => {
                            const globalIdx = threadStartIndex + idx;
                            const isActive = activeIndex === globalIdx;
                            const thread = entry.item;

                            return (
                              <button
                                key={thread.id}
                                ref={(el) => {
                                  resultRefs.current[globalIdx] = el;
                                }}
                                type="button"
                                onMouseEnter={() => setActiveIndex(globalIdx)}
                                onClick={() => selectResult(entry)}
                                className={`w-full rounded-xl flex items-start gap-3 px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                  isActive
                                    ? 'bg-primary/12 text-on-surface'
                                    : 'hover:bg-surface-container-high/70'
                                }`}
                              >
                                <div className="mt-0.5 shrink-0">
                                  <ScholarAvatar
                                    name={thread.author}
                                    initials={thread.authorInitials}
                                    size="sm"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-sm font-semibold text-on-surface truncate ${
                                      thread.isBangla ? 'font-bangla' : ''
                                    }`}
                                  >
                                    <HighlightMatch text={thread.title} query={trimmedQuery} />
                                  </p>
                                  <p
                                    className={`text-xs text-on-surface-variant line-clamp-1 mt-0.5 ${
                                      thread.isBangla ? 'font-bangla' : ''
                                    }`}
                                  >
                                    <HighlightMatch text={thread.excerpt} query={trimmedQuery} />
                                  </p>
                                  <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant mt-1 tabular-nums">
                                    <span className="text-tertiary font-semibold font-bangla">
                                      {thread.category}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate font-bangla">{thread.author}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="shrink-0">{thread.likes} likes</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="shrink-0">
                                      {thread.replies.length}{' '}
                                      {thread.replies.length === 1 ? 'reply' : 'replies'}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}
                </>
              )}
            </div>

            {/* Footer Keyboard Legend */}
            <div className="px-4 sm:px-5 py-2.5 bg-surface-container-low border-t border-outline-variant/20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-on-surface-variant">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/35 font-mono text-[10px] text-on-surface">
                    ↑↓
                  </kbd>
                  <span>Navigate</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/35 font-mono text-[10px] text-on-surface">
                    ↵
                  </kbd>
                  <span>Open</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/35 font-mono text-[10px] text-on-surface">
                    ⌘K
                  </kbd>
                  <span>Toggle anywhere</span>
                </span>
              </div>
              <span className="tabular-nums font-medium">
                {trimmedQuery
                  ? `${visibleResults.length} matching ${visibleResults.length === 1 ? 'item' : 'items'}`
                  : `${episodes.length} episodes · ${scholars.length} scholars · ${threads.length} threads`}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

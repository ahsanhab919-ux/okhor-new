import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ARCHIVE_DISCIPLINES,
  ARCHIVE_DISCIPLINE_META,
} from '../../data/mockArchiveData';
import { Episode } from '../../types/okkhor';
import { downloadEpisodeMonograph, formatTimestamp } from '../../utils/fileExports';
import { getRelatedEpisodes } from '../../utils/recommendations';
import { HorizontalScrollControl } from '../HorizontalScrollControl';
import { SmartImage } from '../SmartImage';
import { ThumbnailProgressOverlay } from '../ThumbnailProgressOverlay';
import { ThumbnailStatusBadge, getEpisodeStatusBadge } from '../ThumbnailStatusBadge';
import { getEpisodeWatchStats, isEpisodeWatched } from '../../utils/watchProgress';

const RELEASE_REMINDERS_KEY = 'okkhor-release-reminders-v1';

type SearchScope = 'all' | 'title' | 'author' | 'description';
type SortMode = 'relevant' | 'reads' | 'rating' | 'newest' | 'duration';
type DifficultyFilter = 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
type DurationFilter = 'All' | 'short' | 'medium' | 'long';

const ARCHIVE_SCROLL_KEY = 'okkhor-archive-scroll-y';

const THUMBNAIL_CROPS = [
  'center center',
  '25% 20%',
  '75% 30%',
  '30% 75%',
  '70% 70%',
  '50% 15%',
];

const DISCIPLINE_TINT_WASH: Record<string, string> = {
  'Computer Vision': 'from-sky-950/50 via-transparent to-black/75',
  'Model Training': 'from-indigo-950/55 via-transparent to-black/75',
  Genetics: 'from-emerald-950/50 via-transparent to-black/75',
  'Edge Computing': 'from-amber-950/50 via-transparent to-black/75',
  IoT: 'from-teal-950/50 via-transparent to-black/75',
  CNNs: 'from-blue-950/55 via-transparent to-black/75',
  LLMs: 'from-violet-950/55 via-transparent to-black/75',
  Robotics: 'from-orange-950/50 via-transparent to-black/75',
  'Deep Learning': 'from-cyan-950/55 via-transparent to-black/75',
  Algorithm: 'from-slate-900/55 via-transparent to-black/75',
  'Distributed Systems': 'from-zinc-900/55 via-transparent to-black/75',
  'Nano Tech': 'from-rose-950/50 via-transparent to-black/75',
  'Forgotten Gems': 'from-amber-900/55 via-transparent to-black/75',
};

function getThumbnailSeed(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function parseReadCount(reads: string): number {
  const normalized = reads.trim().toLowerCase();
  if (normalized.endsWith('k')) {
    return parseFloat(normalized.slice(0, -1)) * 1000;
  }
  if (normalized.endsWith('m')) {
    return parseFloat(normalized.slice(0, -1)) * 1_000_000;
  }
  const numeric = parseFloat(normalized.replace(/,/g, ''));
  return Number.isNaN(numeric) ? 0 : numeric;
}

function parseEpisodeDate(dateStr: string): number {
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(trimmed)})`, 'gi'));
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={idx}
            className="bg-primary/25 text-on-surface rounded px-0.5 font-semibold"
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

interface ArchiveShowcaseCardProps {
  episode: Episode;
  badgeText?: string;
  badgeAccent?: 'default' | 'primary' | 'tertiary';
  progressSeconds?: number;
  isSaved: boolean;
  isQueued: boolean;
  isOfflineCached: boolean;
  isReminderSet?: boolean;
  searchQuery?: string;
  showSummary?: boolean;
  isResumeCard?: boolean;
  onCardClick: () => void;
  onPlayClick: () => void;
  onPreviewClick: () => void;
  onToggleSave: () => void;
  onToggleQueue: () => void;
  onToggleOffline: () => void;
  onToggleReminder?: () => void;
  onDetailClick?: () => void;
  onClearProgress?: () => void;
}

const ArchiveShowcaseCard: React.FC<ArchiveShowcaseCardProps> = ({
  episode,
  badgeText,
  badgeAccent = 'default',
  progressSeconds,
  isSaved,
  isQueued,
  isOfflineCached,
  isReminderSet = false,
  searchQuery = '',
  showSummary = false,
  isResumeCard = false,
  onCardClick,
  onPlayClick,
  onPreviewClick,
  onToggleSave,
  onToggleQueue,
  onToggleOffline,
  onToggleReminder,
  onDetailClick,
  onClearProgress,
}) => {
  const statusBadge = getEpisodeStatusBadge(episode);
  const watchStats = getEpisodeWatchStats(episode, progressSeconds);
  const completed = watchStats.isCompleted;
  const hasProgress = watchStats.isInProgress;
  const progressPercent = watchStats.percent;
  const remainingMinutes = hasProgress ? watchStats.remainingMinutes : null;

  const seed = getThumbnailSeed(episode.id);
  const cropPosition = THUMBNAIL_CROPS[seed % THUMBNAIL_CROPS.length];
  const disciplineWash =
    DISCIPLINE_TINT_WASH[episode.discipline] ??
    'from-black/30 via-transparent to-black/70';

  const badgeClass =
    badgeAccent === 'primary'
      ? 'bg-primary text-on-primary'
      : badgeAccent === 'tertiary'
        ? 'bg-tertiary text-on-tertiary'
        : 'bg-black/75 text-white backdrop-blur-sm';

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onCardClick();
    }
  };

  return (
    <article
      tabIndex={0}
      onClick={onCardClick}
      onKeyDown={handleCardKeyDown}
      aria-label={`${episode.title} — ${episode.discipline}`}
      className="group cursor-pointer rounded-xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all duration-200 flex flex-col h-full"
    >
      <div className="aspect-[16/10] overflow-hidden relative bg-surface-container-low">
        <SmartImage
          src={episode.image}
          alt={episode.title}
          style={{ objectPosition: cropPosition }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div
          className={`absolute inset-0 bg-gradient-to-b ${disciplineWash} pointer-events-none`}
        />

        <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-7.5rem)]">
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}
          >
            {badgeText ?? episode.episodeCode}
          </span>
          {statusBadge && (
            <ThumbnailStatusBadge
              status={statusBadge.status}
              releaseWindow={statusBadge.releaseWindow}
            />
          )}
        </div>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
          {onDetailClick && (
            <button
              type="button"
              aria-label={`Open full paper for ${episode.title}`}
              title="Open full paper"
              onClick={(e) => {
                e.stopPropagation();
                onDetailClick();
              }}
              className="w-7 h-7 rounded-full bg-black/70 text-white hover:bg-primary hover:text-on-primary backdrop-blur-sm flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-sm">menu_book</span>
            </button>
          )}

          <button
            type="button"
            aria-label={`Quick preview ${episode.title}`}
            title="Quick preview"
            onClick={(e) => {
              e.stopPropagation();
              onPreviewClick();
            }}
            className="w-7 h-7 rounded-full bg-black/70 text-white hover:bg-primary hover:text-on-primary backdrop-blur-sm flex items-center justify-center transition-colors opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-sm">visibility</span>
          </button>

          <button
            type="button"
            aria-label={
              isQueued
                ? `Remove ${episode.title} from Up Next Queue`
                : `Add ${episode.title} to Up Next Queue`
            }
            aria-pressed={isQueued}
            title={isQueued ? 'In Up Next Queue' : 'Add to Up Next Queue'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleQueue();
            }}
            className={`w-7 h-7 rounded-full backdrop-blur-sm flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isQueued
                ? 'bg-tertiary text-on-tertiary'
                : 'bg-black/70 text-white hover:bg-primary hover:text-on-primary opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
            }`}
          >
            <span className="material-symbols-outlined text-sm">
              {isQueued ? 'playlist_add_check' : 'playlist_add'}
            </span>
          </button>

          <button
            type="button"
            aria-label={
              isOfflineCached
                ? `Remove offline copy of ${episode.title}`
                : `Download ${episode.title} for offline reading`
            }
            aria-pressed={isOfflineCached}
            title={
              isOfflineCached ? 'Available Offline (Click to remove)' : 'Save for Offline'
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleOffline();
            }}
            className={`w-7 h-7 rounded-full backdrop-blur-sm flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isOfflineCached
                ? 'bg-emerald-500/90 text-white'
                : 'bg-black/70 text-white hover:bg-primary hover:text-on-primary opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
            }`}
          >
            <span className="material-symbols-outlined text-sm">
              {isOfflineCached ? 'offline_pin' : 'download_for_offline'}
            </span>
          </button>

          {onClearProgress && hasProgress && (
            <button
              type="button"
              aria-label={`Remove ${episode.title} from Resume Watching`}
              title="Remove from Resume Watching"
              onClick={(e) => {
                e.stopPropagation();
                onClearProgress();
              }}
              className="w-7 h-7 rounded-full bg-black/70 text-white hover:bg-error hover:text-on-error backdrop-blur-sm flex items-center justify-center transition-colors opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          )}

          <button
            type="button"
            aria-label={
              isSaved
                ? `Remove ${episode.title} from My Library`
                : `Save ${episode.title} to My Library`
            }
            aria-pressed={isSaved}
            title={isSaved ? 'Saved in My Library' : 'Save to My Library'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            className={`w-7 h-7 rounded-full backdrop-blur-sm flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isSaved
                ? 'bg-primary text-on-primary'
                : 'bg-black/70 text-white hover:bg-primary hover:text-on-primary'
            }`}
          >
            <span
              className={`material-symbols-outlined text-sm ${
                isSaved ? 'material-symbols-filled' : ''
              }`}
            >
              {isSaved ? 'bookmark_added' : 'bookmark_add'}
            </span>
          </button>
        </div>

        {episode.isComingSoon && onToggleReminder ? (
          <button
            type="button"
            aria-label={
              isReminderSet
                ? `Remove premiere reminder for ${episode.title}`
                : `Notify me when ${episode.title} premieres`
            }
            aria-pressed={isReminderSet}
            title={
              isReminderSet
                ? `Reminder set (${episode.releaseWindow ?? 'Upcoming'})`
                : `Notify me (${episode.releaseWindow ?? 'Coming Soon'})`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleReminder();
            }}
            className={`absolute bottom-3 right-2.5 w-9 h-9 rounded-full border backdrop-blur-sm flex items-center justify-center transition-all duration-200 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isReminderSet
                ? 'bg-indigo-600 text-white border-indigo-300/60 opacity-100'
                : 'bg-black/80 text-white border-white/25 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 hover:bg-indigo-600 hover:border-indigo-400'
            }`}
          >
            <span
              className={`material-symbols-outlined text-lg ${
                isReminderSet ? 'material-symbols-filled' : ''
              }`}
            >
              {isReminderSet ? 'notifications_active' : 'notifications'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            aria-label={hasProgress ? `Resume ${episode.title}` : `Watch ${episode.title}`}
            title={hasProgress ? 'Resume in Watch Theater' : 'Watch Episode'}
            onClick={(e) => {
              e.stopPropagation();
              onPlayClick();
            }}
            className="absolute bottom-3 right-2.5 w-9 h-9 rounded-full bg-black/80 text-white border border-white/25 backdrop-blur-sm flex items-center justify-center opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 hover:bg-primary hover:text-on-primary hover:border-primary transition-all duration-200 shadow-lg focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-xl material-symbols-filled">
              play_arrow
            </span>
          </button>
        )}

        <ThumbnailProgressOverlay
          episode={episode}
          watchedSeconds={progressSeconds}
          statusPosition="bottom-left"
        />
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary truncate">
            <span>{episode.discipline}</span>
            <span aria-hidden="true" className="text-outline">
              ·
            </span>
            <span className="text-on-surface-variant font-medium">{episode.difficulty}</span>
            {completed && (
              <>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <span className="text-emerald-500 font-semibold">Watched</span>
              </>
            )}
            {isOfflineCached && (
              <>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <span className="text-emerald-500 font-semibold">Offline</span>
              </>
            )}
          </div>
          <h3 className="font-headline font-bold text-sm text-on-surface leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-primary transition-colors">
            <HighlightedText text={episode.title} query={searchQuery} />
          </h3>
          {showSummary ? (
            <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
              <HighlightedText text={episode.summary} query={searchQuery} />
            </p>
          ) : (
            <p className="text-xs text-on-surface-variant truncate">
              <HighlightedText text={episode.authors} query={searchQuery} />
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-outline-variant/20 flex items-center justify-between text-[11px] text-on-surface-variant gap-2 tabular-nums">
          {isResumeCard && hasProgress ? (
            <>
              <span className="text-primary font-semibold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-xs">play_circle</span>
                Resume {formatTimestamp(watchStats.watchedSeconds)}
              </span>
              <span className="shrink-0 font-mono text-on-surface-variant">
                {remainingMinutes}m left
              </span>
            </>
          ) : hasProgress ? (
            <>
              <span className="text-primary font-semibold truncate">
                {progressPercent}% · {episode.duration}
              </span>
              <span className="shrink-0">{episode.reads} reads</span>
            </>
          ) : completed ? (
            <>
              <span className="text-emerald-500 font-semibold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-xs material-symbols-filled">
                  check_circle
                </span>
                Watched · {episode.duration}
              </span>
              <span className="shrink-0">{episode.rating.toFixed(1)} ★</span>
            </>
          ) : episode.isComingSoon ? (
            <>
              <span className="text-indigo-400 font-semibold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-xs">schedule</span>
                {episode.releaseWindow ? `Premiering ${episode.releaseWindow}` : 'Upcoming'} ·{' '}
                {episode.duration}
              </span>
              <span className="shrink-0 font-semibold">
                {isReminderSet ? 'Reminder Set' : 'Preview'}
              </span>
            </>
          ) : (
            <>
              <span>
                {episode.duration} · {episode.rating.toFixed(1)} ★
              </span>
              <span className={episode.isExclusive ? 'text-amber-400 font-semibold' : undefined}>
                {episode.isExclusive ? 'Exclusive' : `${episode.reads} reads`}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
};

interface ArchiveShelfRowProps {
  title: string;
  subtitle: string;
  episodes: Episode[];
  headerRight?: React.ReactNode;
  sectionRef?: React.RefObject<HTMLElement | null>;
  renderCard: (ep: Episode, index: number) => React.ReactNode;
}

const ArchiveShelfRow: React.FC<ArchiveShelfRowProps> = ({
  title,
  subtitle,
  episodes,
  headerRight,
  sectionRef,
  renderCard,
}) => (
  <HorizontalScrollControl
    title={title}
    subtitle={subtitle}
    itemCount={episodes.length}
    headerRight={headerRight}
    sectionRef={sectionRef}
  >
    {episodes.map((ep, idx) => (
      <div
        key={ep.id}
        className="shrink-0 w-[82%] sm:w-[calc((100%-1.25rem)/2)] xl:w-[calc((100%-3.75rem)/4)] snap-start"
      >
        {renderCard(ep, idx)}
      </div>
    ))}
  </HorizontalScrollControl>
);

export const MasterArchiveScreen: React.FC = () => {
  const {
    navigate,
    episodes,
    showToast,
    user,
    savedEpisodeIds,
    toggleSaveEpisode,
    customQueueIds,
    toggleQueueEpisode,
    clearCustomQueue,
    watchProgress,
    updateWatchProgress,
    openPlayer,
    cachedArticles,
    cacheEpisodeForOffline,
    removeOfflineEpisode,
    archiveRouteParams,
    setArchiveRouteParams,
  } = useApp();

  const selectedFilter = archiveRouteParams.filter;
  const searchQuery = archiveRouteParams.q;
  const difficultyFilter = (archiveRouteParams.difficulty as DifficultyFilter) || 'All';
  const durationFilter = (archiveRouteParams.duration as DurationFilter) || 'All';
  const offlineOnly = archiveRouteParams.offline;
  const unwatchedOnly = archiveRouteParams.unwatched;

  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [sortMode, setSortMode] = useState<SortMode>('relevant');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [heroPaused, setHeroPaused] = useState(false);
  const [previewContext, setPreviewContext] = useState<{
    list: Episode[];
    index: number;
    label: string;
  } | null>(null);

  const [heroIndex, setHeroIndex] = useState(0);
  const [releaseReminderIds, setReleaseReminderIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(RELEASE_REMINDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const toggleReleaseReminder = (ep: Episode) => {
    setReleaseReminderIds((prev) => {
      const exists = prev.includes(ep.id);
      const next = exists ? prev.filter((id) => id !== ep.id) : [...prev, ep.id];
      try {
        window.localStorage.setItem(RELEASE_REMINDERS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast(
        exists
          ? `Removed release reminder for ${ep.episodeCode}.`
          : `Reminder set for ${ep.title} (${ep.releaseWindow ?? 'Coming Soon'}).`,
        exists ? 'info' : 'success'
      );
      return next;
    });
  };

  const recentSectionRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previewModalScrollRef = useRef<HTMLDivElement>(null);

  const previewEpisode = previewContext?.list[previewContext.index] ?? null;

  const previewRelated = useMemo(
    () => (previewEpisode ? getRelatedEpisodes(previewEpisode, episodes, 6) : []),
    [previewEpisode, episodes]
  );

  useEffect(() => {
    if (previewEpisode && previewModalScrollRef.current) {
      previewModalScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [previewEpisode?.id]);

  const openPreview = (episode: Episode, list: Episode[], label: string) => {
    const idx = Math.max(
      0,
      list.findIndex((item) => item.id === episode.id)
    );
    setPreviewContext({ list, index: idx, label });
  };

  // Restore scroll position when returning to /#/archive via Browser Back
  useEffect(() => {
    try {
      const savedScroll = window.sessionStorage.getItem(ARCHIVE_SCROLL_KEY);
      if (savedScroll) {
        const y = Number(savedScroll);
        window.sessionStorage.removeItem(ARCHIVE_SCROLL_KEY);
        if (!Number.isNaN(y) && y > 0) {
          window.requestAnimationFrame(() => {
            window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
          });
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Track scroll for floating Back-to-Top button
  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 560);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroBillboards = useMemo(() => {
    const ids = ['ep-quantum-revolution', 'ep-future-of-agi', 'ep-decoding-vellum'];
    return ids
      .map((id) => episodes.find((e) => e.id === id))
      .filter((e): e is Episode => Boolean(e));
  }, [episodes]);

  // Auto-rotate hero spotlight every 8s unless paused or filtered
  useEffect(() => {
    if (heroPaused || previewEpisode || heroBillboards.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % heroBillboards.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [heroPaused, previewEpisode, heroBillboards.length]);

  // Keyboard shortcuts: '/' focuses search, 'Escape' closes preview, Left/Right steps preview modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (previewContext) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          setPreviewContext(null);
          return;
        }
        if (event.key === 'ArrowLeft' && previewContext.list.length > 1) {
          event.preventDefault();
          event.stopPropagation();
          setPreviewContext((prev) =>
            prev
              ? {
                  ...prev,
                  index: (prev.index - 1 + prev.list.length) % prev.list.length,
                }
              : null
          );
          return;
        }
        if (event.key === 'ArrowRight' && previewContext.list.length > 1) {
          event.preventDefault();
          event.stopPropagation();
          setPreviewContext((prev) =>
            prev
              ? {
                  ...prev,
                  index: (prev.index + 1) % prev.list.length,
                }
              : null
          );
          return;
        }
      }

      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        event.key === 'Escape' &&
        document.activeElement === searchInputRef.current
      ) {
        if (searchQuery) {
          setArchiveRouteParams({ q: '' });
        } else {
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [searchQuery, previewContext, setArchiveRouteParams]);

  const openEpisode = (episodeId: string) => {
    try {
      window.sessionStorage.setItem(ARCHIVE_SCROLL_KEY, String(window.scrollY));
    } catch {
      // Ignore storage errors
    }
    navigate('episode-detail', { transition: 'push', episodeId });
  };

  const handleToggleOffline = (ep: Episode) => {
    if (cachedArticles[ep.id]) {
      void removeOfflineEpisode(ep.id);
    } else {
      void cacheEpisodeForOffline(ep);
    }
  };

  const isSearching = searchQuery.trim().length > 0;
  const hasActiveFacets =
    difficultyFilter !== 'All' ||
    durationFilter !== 'All' ||
    offlineOnly ||
    unwatchedOnly;
  const isFilteredView = isSearching || selectedFilter !== 'All' || hasActiveFacets;

  const activeFilterCount =
    (selectedFilter !== 'All' ? 1 : 0) +
    (difficultyFilter !== 'All' ? 1 : 0) +
    (durationFilter !== 'All' ? 1 : 0) +
    (offlineOnly ? 1 : 0) +
    (unwatchedOnly ? 1 : 0);

  const activeHero = heroBillboards[heroIndex % heroBillboards.length] ?? episodes[0];
  const heroWatchedSeconds = watchProgress[activeHero.id] ?? 0;
  const isHeroSaved = savedEpisodeIds.includes(activeHero.id);

  const resumeWatchingEpisodes = useMemo(() => {
    return episodes
      .filter((ep) => {
        const sec = watchProgress[ep.id] ?? 0;
        return sec > 0 && !isEpisodeWatched(ep, sec);
      })
      .sort((a, b) => (watchProgress[b.id] ?? 0) - (watchProgress[a.id] ?? 0));
  }, [episodes, watchProgress]);

  const trendingEpisodes = useMemo(() => {
    return [...episodes]
      .sort((a, b) => parseReadCount(b.reads) - parseReadCount(a.reads))
      .slice(0, 12);
  }, [episodes]);

  const sampleEpisodes = useMemo(() => {
    const primaryIds = [
      'ep-crispr-mammalian',
      'ep-object-detection',
      'ep-quantum-supremacy',
      'ep-climate-sensor-networks',
    ];
    const primary = primaryIds
      .map((id) => episodes.find((e) => e.id === id))
      .filter((e): e is Episode => Boolean(e));
    const others = episodes.filter((e) => e.isFreeSample && !primaryIds.includes(e.id));
    return [...primary, ...others];
  }, [episodes]);

  const latestEpisodes = useMemo(() => {
    const primaryIds = [
      'ep-neural-architecture',
      'ep-6g-terahertz',
      'ep-tinyml-edge',
      'ep-tactile-robotics',
    ];
    const primary = primaryIds
      .map((id) => episodes.find((e) => e.id === id))
      .filter((e): e is Episode => Boolean(e));
    const remainingLatest = episodes.filter(
      (e) => e.isLatest && !primaryIds.includes(e.id)
    );
    return [...primary, ...remainingLatest];
  }, [episodes]);

  const customQueueEpisodes = useMemo(() => {
    return customQueueIds
      .map((id) => episodes.find((e) => e.id === id))
      .filter((e): e is Episode => Boolean(e));
  }, [customQueueIds, episodes]);

  const exclusiveEpisodes = useMemo(
    () => episodes.filter((ep) => ep.isExclusive && !ep.isComingSoon),
    [episodes]
  );

  const comingSoonEpisodes = useMemo(
    () => episodes.filter((ep) => ep.isComingSoon),
    [episodes]
  );

  const disciplineCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ep of episodes) {
      const key = ep.discipline.toLowerCase();
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [episodes]);

  const unwatchedCount = useMemo(
    () => episodes.filter((ep) => !isEpisodeWatched(ep, watchProgress[ep.id])).length,
    [episodes, watchProgress]
  );

  const filteredEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = episodes.filter((ep) => {
      const filterLower = selectedFilter.toLowerCase();
      const watchedSec = watchProgress[ep.id] ?? 0;
      const matchesFilter =
        selectedFilter === 'All' ||
        (selectedFilter === 'Resume Watching' &&
          watchedSec > 0 &&
          !isEpisodeWatched(ep, watchedSec)) ||
        (selectedFilter === 'Trending' && parseReadCount(ep.reads) >= 12000) ||
        (selectedFilter === 'Free Samples' && ep.isFreeSample) ||
        (selectedFilter === 'Latest Episodes' && ep.isLatest) ||
        (selectedFilter === 'Exclusive' && ep.isExclusive) ||
        (selectedFilter === 'Coming Soon' && ep.isComingSoon) ||
        (selectedFilter === 'Saved' && savedEpisodeIds.includes(ep.id)) ||
        (selectedFilter === 'Up Next Queue' && customQueueIds.includes(ep.id)) ||
        ep.discipline.toLowerCase() === filterLower ||
        ep.category.toLowerCase() === filterLower;

      if (!matchesFilter) return false;

      if (difficultyFilter !== 'All' && ep.difficulty !== difficultyFilter) {
        return false;
      }

      if (durationFilter !== 'All') {
        const mins = Math.round((ep.audioDurationSeconds || 600) / 60);
        if (durationFilter === 'short' && mins >= 15) return false;
        if (durationFilter === 'medium' && (mins < 15 || mins > 20)) return false;
        if (durationFilter === 'long' && mins <= 20) return false;
      }

      if (offlineOnly && !cachedArticles[ep.id]) {
        return false;
      }

      if (unwatchedOnly && isEpisodeWatched(ep, watchedSec)) {
        return false;
      }

      if (!q) return true;

      const titleMatch = ep.title.toLowerCase().includes(q);
      const authorMatch = ep.authors.toLowerCase().includes(q);
      const descriptionMatch =
        ep.summary.toLowerCase().includes(q) ||
        (ep.subtitle?.toLowerCase().includes(q) ?? false);

      return searchScope === 'title'
        ? titleMatch
        : searchScope === 'author'
          ? authorMatch
          : searchScope === 'description'
            ? descriptionMatch
            : titleMatch || authorMatch || descriptionMatch;
    });

    if (sortMode === 'reads' || (sortMode === 'relevant' && selectedFilter === 'Trending')) {
      return [...list].sort((a, b) => parseReadCount(b.reads) - parseReadCount(a.reads));
    }
    if (sortMode === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    if (sortMode === 'newest') {
      return [...list].sort((a, b) => parseEpisodeDate(b.date) - parseEpisodeDate(a.date));
    }
    if (sortMode === 'duration') {
      return [...list].sort((a, b) => a.audioDurationSeconds - b.audioDurationSeconds);
    }
    if (selectedFilter === 'Resume Watching') {
      return [...list].sort(
        (a, b) => (watchProgress[b.id] ?? 0) - (watchProgress[a.id] ?? 0)
      );
    }
    return list;
  }, [
    episodes,
    searchQuery,
    searchScope,
    selectedFilter,
    savedEpisodeIds,
    customQueueIds,
    watchProgress,
    sortMode,
    difficultyFilter,
    durationFilter,
    offlineOnly,
    unwatchedOnly,
    cachedArticles,
  ]);

  const energySpotlight =
    episodes.find((e) => e.id === 'ep-perovskite-solar') ?? episodes[15];
  const batterySpotlight =
    episodes.find((e) => e.id === 'ep-solid-state-batteries') ?? episodes[16];

  const disciplineSections = useMemo(() => {
    return ARCHIVE_DISCIPLINES.map((disc) => {
      const meta = ARCHIVE_DISCIPLINE_META[disc] ?? {
        title: disc,
        subtitle: `Curated research monographs and studio briefings in ${disc}`,
      };
      const items = episodes.filter(
        (ep) => ep.discipline.toLowerCase() === disc.toLowerCase()
      );
      return {
        discipline: disc,
        title: meta.title,
        subtitle: meta.subtitle,
        episodes: items,
        allEpisodeIds: items.map((i) => i.id),
      };
    }).filter((section) => section.episodes.length > 0);
  }, [episodes]);

  const offlineCachedCount = Object.keys(cachedArticles).length;

  const primaryIndexTabs = [
    { label: 'All', icon: 'library_books' },
    {
      label: 'Resume Watching',
      icon: 'play_circle',
      count: resumeWatchingEpisodes.length,
    },
    ...(customQueueEpisodes.length > 0
      ? [
          {
            label: 'Up Next Queue',
            icon: 'playlist_play',
            count: customQueueEpisodes.length,
          },
        ]
      : []),
    { label: 'Trending', icon: 'trending_up' },
    { label: 'Free Samples', icon: 'auto_awesome' },
    { label: 'Latest Episodes', icon: 'schedule' },
    { label: 'Exclusive', icon: 'workspace_premium', count: exclusiveEpisodes.length },
    { label: 'Coming Soon', icon: 'upcoming', count: comingSoonEpisodes.length },
    { label: 'Saved', icon: 'bookmark', count: savedEpisodeIds.length },
    { label: 'Energy Science', icon: 'bolt' },
    { label: 'Telecommunication', icon: 'cell_tower' },
    { label: 'Data Science', icon: 'analytics' },
  ];

  const resetAllFilters = () => {
    setArchiveRouteParams({
      filter: 'All',
      q: '',
      difficulty: 'All',
      duration: 'All',
      offline: false,
      unwatched: false,
    });
    setSearchScope('all');
    setSortMode('relevant');
  };

  const handleSelectSidebarFilter = (label: string) => {
    setArchiveRouteParams({ filter: label });
    setMobileFiltersOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToLatest = () => {
    resetAllFilters();
    window.setTimeout(() => {
      recentSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (selectedFilter !== 'All') {
    activeChips.push({
      key: 'filter',
      label: `Index: ${selectedFilter}`,
      onClear: () => setArchiveRouteParams({ filter: 'All' }),
    });
  }
  if (difficultyFilter !== 'All') {
    activeChips.push({
      key: 'difficulty',
      label: `Level: ${difficultyFilter}`,
      onClear: () => setArchiveRouteParams({ difficulty: 'All' }),
    });
  }
  if (durationFilter !== 'All') {
    const lengthLabel =
      durationFilter === 'short'
        ? '< 15m'
        : durationFilter === 'medium'
          ? '15–20m'
          : '20m+';
    activeChips.push({
      key: 'duration',
      label: `Length: ${lengthLabel}`,
      onClear: () => setArchiveRouteParams({ duration: 'All' }),
    });
  }
  if (offlineOnly) {
    activeChips.push({
      key: 'offline',
      label: 'Offline Ready',
      onClear: () => setArchiveRouteParams({ offline: false }),
    });
  }
  if (unwatchedOnly) {
    activeChips.push({
      key: 'unwatched',
      label: 'Unwatched Only',
      onClear: () => setArchiveRouteParams({ unwatched: false }),
    });
  }
  if (isSearching) {
    activeChips.push({
      key: 'query',
      label: `Search: "${searchQuery.trim()}"`,
      onClear: () => setArchiveRouteParams({ q: '' }),
    });
  }

  const renderSidebarContent = () => (
    <>
      <div className="space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
          Archive Index
        </p>
        {primaryIndexTabs.map((item) => {
          const isActive = selectedFilter === item.label;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => handleSelectSidebarFilter(item.label)}
              aria-pressed={isActive}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-primary/15 text-primary border border-primary/25'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <span className="material-symbols-outlined text-base shrink-0">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="text-[10px] font-mono tabular-nums text-outline shrink-0">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2">
          Disciplines
        </p>
        <div className="flex flex-wrap lg:flex-col gap-1">
          {ARCHIVE_DISCIPLINES.map((disc) => {
            const count = disciplineCounts[disc.toLowerCase()] ?? 0;
            const isActive = selectedFilter === disc;
            return (
              <button
                key={disc}
                type="button"
                onClick={() => handleSelectSidebarFilter(disc)}
                aria-pressed={isActive}
                className={`flex items-center justify-between gap-2 text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                  isActive
                    ? 'bg-tertiary/15 text-tertiary font-bold'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="truncate">{disc}</span>
                {count > 0 && (
                  <span className="text-[10px] font-mono tabular-nums text-outline shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Bar Contract: Brand — Single-Line Nav — Primary Actions */}
      <header className="sticky top-0 z-50 h-16 bg-surface/92 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => navigate('landing', { transition: 'push_back' })}
          className="text-xl font-extrabold font-headline tracking-tight text-on-surface whitespace-nowrap shrink-0"
        >
          Okkhor
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-on-surface-variant">
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-primary font-semibold whitespace-nowrap shrink-0"
          >
            Browse
          </button>
          <button
            type="button"
            onClick={() => navigate('explore', { transition: 'none' })}
            className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
          >
            Methods
          </button>
          <button
            type="button"
            onClick={() => navigate('scholars', { transition: 'none' })}
            className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
          >
            Scholars
          </button>
          <button
            type="button"
            onClick={() => navigate('library', { transition: 'push' })}
            className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
          >
            My Library
          </button>
          <button
            type="button"
            onClick={() => navigate('analytics', { transition: 'push' })}
            className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
          >
            Scholar OS
          </button>
          <button
            type="button"
            onClick={() => navigate('admin-panel', { transition: 'push' })}
            className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 text-primary font-semibold"
          >
            <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
            Admin Panel
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('creator-studio', { transition: 'slide_up' })}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-high border border-outline-variant/35 text-xs font-bold hover:bg-surface-container-highest transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-sm text-tertiary">
              upload_file
            </span>
            Submit Paper
          </button>

          {user.signedIn ? (
            <button
              type="button"
              onClick={() => navigate('profile', { transition: 'push' })}
              aria-label={`Open profile for ${user.name}`}
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary/50 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 rounded-md bg-primary/15 text-primary text-xs font-extrabold flex items-center justify-center">
                {user.avatarInitials}
              </span>
              <span className="hidden lg:inline text-xs font-semibold text-on-surface max-w-[130px] truncate">
                {user.name}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('sign-in', { transition: 'push' })}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold shadow hover:opacity-95 whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Content Workspace with Sticky Desktop Sidebar & Collapsible Mobile Drawer */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Desktop Sticky Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-outline-variant/20 bg-surface-container-low/50 p-5 space-y-6 lg:sticky lg:top-16 lg:self-start lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto custom-scrollbar">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Collapsible Filter Bar */}
        <div className="lg:hidden border-b border-outline-variant/20 bg-surface-container-low/60 px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container border border-outline-variant/30 text-xs font-bold text-on-surface"
            >
              <span className="material-symbols-outlined text-base text-primary">tune</span>
              <span>Index & Disciplines</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary text-[10px] font-mono tabular-nums">
                  {activeFilterCount}
                </span>
              )}
              <span className="material-symbols-outlined text-base">
                {mobileFiltersOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              {selectedFilter !== 'All' && (
                <span className="text-xs font-semibold text-primary truncate">
                  {selectedFilter}
                </span>
              )}
              {isFilteredView && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-bold text-tertiary hover:underline shrink-0"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {mobileFiltersOpen && (
            <div className="pt-2 space-y-5 animate-okkhor-fade-in">
              {renderSidebarContent()}
            </div>
          )}
        </div>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 space-y-8 min-w-0">
          {/* Top Real-Time Archive Search Bar + Multi-Facet Chips */}
          <section aria-label="Archive article search and filters" className="space-y-3">
            <div className="flex flex-col xl:flex-row xl:items-center gap-3">
              <div className="relative flex-1 flex items-center">
                <span className="material-symbols-outlined text-xl text-primary absolute left-4 pointer-events-none">
                  search
                </span>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setArchiveRouteParams({ q: e.target.value })}
                  aria-label="Search papers, topics, or authors"
                  placeholder="Search papers, authors, or topics... (Press / to focus)"
                  className="w-full pl-12 pr-28 py-3 rounded-xl bg-surface-container border border-outline-variant/35 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                />
                <div className="absolute right-3 flex items-center gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-on-surface-variant">
                    {filteredEpisodes.length}{' '}
                    {filteredEpisodes.length === 1 ? 'title' : 'titles'}
                  </span>
                  {isSearching && (
                    <button
                      type="button"
                      onClick={() => setArchiveRouteParams({ q: '' })}
                      aria-label="Clear search query"
                      className="p-1 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                role="group"
                aria-label="Search fields"
                className="flex items-center gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant/25 overflow-x-auto no-scrollbar shrink-0"
              >
                {(
                  [
                    { id: 'all', label: 'All Fields' },
                    { id: 'title', label: 'Title' },
                    { id: 'author', label: 'Author' },
                    { id: 'description', label: 'Abstract' },
                  ] as const
                ).map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => setSearchScope(scope.id)}
                    aria-pressed={searchScope === scope.id}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      searchScope === scope.id
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Multi-Facet Filter Bar: Difficulty, Duration, Offline & Unwatched */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-container border border-outline-variant/25">
                  {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map(
                    (level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setArchiveRouteParams({ difficulty: level })}
                        aria-pressed={difficultyFilter === level}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          difficultyFilter === level
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {level === 'All' ? 'All Levels' : level}
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-container border border-outline-variant/25">
                  {(
                    [
                      { id: 'All', label: 'Any Length' },
                      { id: 'short', label: '< 15m' },
                      { id: 'medium', label: '15–20m' },
                      { id: 'long', label: '20m+' },
                    ] as const
                  ).map((bucket) => (
                    <button
                      key={bucket.id}
                      type="button"
                      onClick={() => setArchiveRouteParams({ duration: bucket.id })}
                      aria-pressed={durationFilter === bucket.id}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        durationFilter === bucket.id
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {bucket.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setArchiveRouteParams({ offline: !offlineOnly })}
                  aria-pressed={offlineOnly}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    offlineOnly
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-surface-container text-on-surface-variant border-outline-variant/25 hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">offline_pin</span>
                  <span>Offline Ready</span>
                  {offlineCachedCount > 0 && (
                    <span className="font-mono tabular-nums opacity-85">
                      ({offlineCachedCount})
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setArchiveRouteParams({ unwatched: !unwatchedOnly })}
                  aria-pressed={unwatchedOnly}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    unwatchedOnly
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container text-on-surface-variant border-outline-variant/25 hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">visibility_off</span>
                  <span>Unwatched</span>
                  <span className="font-mono tabular-nums opacity-80">
                    ({unwatchedCount})
                  </span>
                </button>
              </div>

              {isFilteredView && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-bold text-primary hover:underline whitespace-nowrap"
                >
                  Reset all filters
                </button>
              )}
            </div>

            {/* Individual Removable Active Filter Chips */}
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onClear}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/12 text-primary border border-primary/25 text-[11px] font-semibold hover:bg-primary/20 transition-colors"
                  >
                    <span>{chip.label}</span>
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Custom Cross-Discipline Up Next Queue Strip */}
          {customQueueEpisodes.length > 0 && (
            <section
              aria-label="Up Next custom study queue"
              className="rounded-xl bg-surface-container border border-tertiary/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-xl text-tertiary shrink-0">
                  playlist_play
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-on-surface">
                    Up Next Study Queue ·{' '}
                    <span className="font-mono tabular-nums text-tertiary">
                      {customQueueEpisodes.length}
                    </span>{' '}
                    {customQueueEpisodes.length === 1 ? 'monograph' : 'monographs'}
                  </div>
                  <p className="text-[11px] text-on-surface-variant truncate max-w-xl">
                    {customQueueEpisodes.map((e) => e.title).join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    openPlayer(
                      'video',
                      customQueueEpisodes[0].id,
                      watchProgress[customQueueEpisodes[0].id],
                      customQueueEpisodes.map((e) => e.id),
                      'Up Next Queue'
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-sm material-symbols-filled">
                    play_arrow
                  </span>
                  Play Queue
                </button>
                <button
                  type="button"
                  onClick={() => setArchiveRouteParams({ filter: 'Up Next Queue' })}
                  className="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary whitespace-nowrap"
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={clearCustomQueue}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-error whitespace-nowrap"
                >
                  Clear
                </button>
              </div>
            </section>
          )}

          {/* Filtered / Search Results View (Clean Focused Catalog Grid) */}
          {isFilteredView ? (
            <section className="space-y-5 pb-10">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
                <div>
                  <h1 className="font-headline font-extrabold text-2xl text-on-surface">
                    {isSearching
                      ? `Results for "${searchQuery.trim()}"`
                      : selectedFilter !== 'All'
                        ? selectedFilter
                        : 'Filtered Monographs'}
                  </h1>
                  <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                    Showing {filteredEpisodes.length}{' '}
                    {filteredEpisodes.length === 1 ? 'monograph' : 'monographs'}
                    {selectedFilter !== 'All' && isSearching
                      ? ` inside ${selectedFilter}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {filteredEpisodes.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        openPlayer(
                          'video',
                          filteredEpisodes[0].id,
                          watchProgress[filteredEpisodes[0].id],
                          filteredEpisodes.map((e) => e.id),
                          selectedFilter !== 'All' ? selectedFilter : 'Filtered Queue'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-sm material-symbols-filled">
                        play_arrow
                      </span>
                      Play All ({filteredEpisodes.length})
                    </button>
                  )}

                  <label
                    htmlFor="archive-sort-select"
                    className="text-xs text-on-surface-variant"
                  >
                    Sort:
                  </label>
                  <select
                    id="archive-sort-select"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="relevant">Relevant</option>
                    <option value="reads">Most Read</option>
                    <option value="rating">Highest Rated</option>
                    <option value="newest">Newest</option>
                    <option value="duration">Shortest First</option>
                  </select>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-bold text-primary hover:bg-surface-container-highest transition-colors whitespace-nowrap shrink-0"
                  >
                    Reset View
                  </button>
                </div>
              </div>

              {filteredEpisodes.length === 0 ? (
                <div className="p-12 rounded-2xl bg-surface-container border border-outline-variant/25 text-center space-y-3">
                  <span className="material-symbols-outlined text-4xl text-outline">
                    search_off
                  </span>
                  <p className="text-base font-headline font-bold text-on-surface">
                    No matching monographs found
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                    {offlineOnly && offlineCachedCount === 0
                      ? 'You have not cached any monographs for offline reading yet. Click the download icon on any card to save it offline.'
                      : 'Try adjusting your difficulty, length, or search query, or reset all active filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold"
                  >
                    Show Full Archive
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                  {filteredEpisodes.map((ep) => {
                    const watchedSec = watchProgress[ep.id] ?? 0;
                    const isResume = selectedFilter === 'Resume Watching';
                    return (
                      <ArchiveShowcaseCard
                        key={ep.id}
                        episode={ep}
                        badgeText={ep.episodeCode}
                        progressSeconds={watchedSec}
                        isSaved={savedEpisodeIds.includes(ep.id)}
                        isQueued={customQueueIds.includes(ep.id)}
                        isOfflineCached={Boolean(cachedArticles[ep.id])}
                        isReminderSet={releaseReminderIds.includes(ep.id)}
                        searchQuery={searchQuery}
                        showSummary={isSearching}
                        isResumeCard={isResume}
                        onCardClick={() =>
                          isResume
                            ? openPlayer(
                                'video',
                                ep.id,
                                watchedSec,
                                filteredEpisodes.map((e) => e.id),
                                'Resume Watching'
                              )
                            : openEpisode(ep.id)
                        }
                        onPlayClick={() =>
                          openPlayer(
                            'video',
                            ep.id,
                            watchedSec,
                            filteredEpisodes.map((e) => e.id),
                            selectedFilter !== 'All' ? selectedFilter : 'Archive Queue'
                          )
                        }
                        onPreviewClick={() =>
                          openPreview(
                            ep,
                            filteredEpisodes,
                            selectedFilter !== 'All' ? selectedFilter : 'Filtered Results'
                          )
                        }
                        onToggleSave={() => toggleSaveEpisode(ep.id)}
                        onToggleQueue={() => toggleQueueEpisode(ep.id)}
                        onToggleOffline={() => handleToggleOffline(ep)}
                        onToggleReminder={() => toggleReleaseReminder(ep)}
                        onDetailClick={isResume ? () => openEpisode(ep.id) : undefined}
                        onClearProgress={
                          isResume
                            ? () => {
                                updateWatchProgress(ep.id, 0);
                                showToast(
                                  `Removed ${ep.episodeCode} from Resume Watching.`,
                                  'info'
                                );
                              }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Netflix-Style Featured Premiere Billboard Hero with Arrow Slide */}
              <section
                aria-label="Featured archive monograph"
                onMouseEnter={() => setHeroPaused(true)}
                onMouseLeave={() => setHeroPaused(false)}
                onFocus={() => setHeroPaused(true)}
                onBlur={() => setHeroPaused(false)}
                className="relative rounded-2xl overflow-hidden border border-outline-variant/30 bg-surface-container-low"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[340px]">
                  <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6 relative z-10">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-primary">
                        <span className="uppercase tracking-widest">
                          Featured Monograph
                        </span>
                        <span aria-hidden="true" className="text-outline">
                          ·
                        </span>
                        <span className="text-on-surface-variant font-semibold">
                          {activeHero.episodeCode}
                        </span>
                        <span aria-hidden="true" className="text-outline">
                          ·
                        </span>
                        <span className="text-on-surface-variant font-semibold">
                          {activeHero.discipline}
                        </span>
                        <span aria-hidden="true" className="text-outline">
                          ·
                        </span>
                        <span className="text-on-surface-variant font-semibold tabular-nums">
                          {activeHero.duration} · {activeHero.rating.toFixed(1)} ★ ·{' '}
                          {activeHero.reads} reads
                        </span>
                      </div>

                      <h1 className="text-2xl sm:text-4xl font-extrabold font-headline tracking-tight leading-tight text-balance max-w-2xl">
                        {activeHero.title}
                      </h1>
                      <p className="text-sm text-on-surface-variant max-w-xl leading-relaxed line-clamp-2">
                        {activeHero.summary}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            openPlayer('video', activeHero.id, heroWatchedSeconds)
                          }
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-lg shadow-primary/20 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                        >
                          <span className="material-symbols-outlined text-lg material-symbols-filled">
                            play_arrow
                          </span>
                          {heroWatchedSeconds > 0
                            ? `Resume at ${formatTimestamp(heroWatchedSeconds)}`
                            : 'Watch Episode'}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEpisode(activeHero.id)}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-xs font-bold hover:bg-surface-container-highest transition-colors whitespace-nowrap shrink-0"
                        >
                          <span className="material-symbols-outlined text-base">
                            menu_book
                          </span>
                          Read Paper
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSaveEpisode(activeHero.id)}
                          aria-pressed={isHeroSaved}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-xs font-bold hover:border-primary/50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <span
                            className={`material-symbols-outlined text-base ${
                              isHeroSaved ? 'text-primary material-symbols-filled' : ''
                            }`}
                          >
                            {isHeroSaved ? 'bookmark_added' : 'bookmark_add'}
                          </span>
                          {isHeroSaved ? 'Saved' : 'Save'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-4 pt-2 border-t border-outline-variant/20">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setHeroIndex(
                                (idx) =>
                                  (idx - 1 + heroBillboards.length) %
                                  heroBillboards.length
                              )
                            }
                            aria-label="Previous spotlight monograph"
                            className="w-7 h-7 rounded-lg bg-surface-container border border-outline-variant/30 flex items-center justify-center text-on-surface hover:border-primary/60 hover:text-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-base">
                              chevron_left
                            </span>
                          </button>

                          {heroBillboards.map((item, idx) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setHeroIndex(idx)}
                              aria-label={`Spotlight ${item.title}`}
                              className={`h-1.5 rounded-full transition-all ${
                                idx === heroIndex % heroBillboards.length
                                  ? 'w-7 bg-primary'
                                  : 'w-2 bg-outline-variant hover:bg-outline'
                              }`}
                            />
                          ))}

                          <button
                            type="button"
                            onClick={() =>
                              setHeroIndex((idx) => (idx + 1) % heroBillboards.length)
                            }
                            aria-label="Next spotlight monograph"
                            className="w-7 h-7 rounded-lg bg-surface-container border border-outline-variant/30 flex items-center justify-center text-on-surface hover:border-primary/60 hover:text-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-base">
                              chevron_right
                            </span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleJumpToLatest}
                          className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          Jump to Latest
                          <span className="material-symbols-outlined text-sm">south</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 h-56 lg:h-auto relative min-h-[240px]">
                    <SmartImage
                      src={activeHero.image}
                      alt={activeHero.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-surface-container-low via-surface-container-low/30 to-transparent hidden lg:block" />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-transparent to-transparent lg:hidden" />
                    {(() => {
                      const heroBadge = getEpisodeStatusBadge(activeHero);
                      return heroBadge ? (
                        <div className="absolute top-4 right-4 z-10">
                          <ThumbnailStatusBadge
                            status={heroBadge.status}
                            releaseWindow={heroBadge.releaseWindow}
                            showReleaseWindow
                          />
                        </div>
                      ) : null;
                    })()}
                    <ThumbnailProgressOverlay
                      episode={activeHero}
                      watchedSeconds={heroWatchedSeconds}
                      statusPosition="bottom-right"
                    />
                  </div>
                </div>
              </section>

              {/* Resume Watching Rail */}
              {resumeWatchingEpisodes.length > 0 && (
                <ArchiveShelfRow
                  title="Resume Watching"
                  subtitle={`Pick up right where you left off, ${user.name}`}
                  episodes={resumeWatchingEpisodes}
                  headerRight={
                    <button
                      type="button"
                      onClick={() => navigate('library', { transition: 'push' })}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      My Library
                      <span className="material-symbols-outlined text-base">
                        chevron_right
                      </span>
                    </button>
                  }
                  renderCard={(ep) => {
                    const watchedSec = watchProgress[ep.id] ?? 0;
                    return (
                      <ArchiveShowcaseCard
                        episode={ep}
                        badgeText={ep.episodeCode}
                        progressSeconds={watchedSec}
                        isSaved={savedEpisodeIds.includes(ep.id)}
                        isQueued={customQueueIds.includes(ep.id)}
                        isOfflineCached={Boolean(cachedArticles[ep.id])}
                        isResumeCard
                        onCardClick={() =>
                          openPlayer(
                            'video',
                            ep.id,
                            watchedSec,
                            resumeWatchingEpisodes.map((item) => item.id),
                            'Resume Watching'
                          )
                        }
                        onPlayClick={() =>
                          openPlayer(
                            'video',
                            ep.id,
                            watchedSec,
                            resumeWatchingEpisodes.map((item) => item.id),
                            'Resume Watching'
                          )
                        }
                        onPreviewClick={() =>
                          openPreview(ep, resumeWatchingEpisodes, 'Resume Watching')
                        }
                        onToggleSave={() => toggleSaveEpisode(ep.id)}
                        onToggleQueue={() => toggleQueueEpisode(ep.id)}
                        onToggleOffline={() => handleToggleOffline(ep)}
                        onDetailClick={() => openEpisode(ep.id)}
                        onClearProgress={() => {
                          updateWatchProgress(ep.id, 0);
                          showToast(
                            `Removed ${ep.episodeCode} from Resume Watching.`,
                            'info'
                          );
                        }}
                      />
                    );
                  }}
                />
              )}

              {/* Free Samples Rail */}
              <ArchiveShelfRow
                title="Free Samples"
                subtitle="Open-access monographs verified by Okkhor Fellows"
                episodes={sampleEpisodes}
                headerRight={
                  <button
                    type="button"
                    onClick={() => handleSelectSidebarFilter('Free Samples')}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    Browse All
                    <span className="material-symbols-outlined text-base">
                      chevron_right
                    </span>
                  </button>
                }
                renderCard={(ep) => (
                  <ArchiveShowcaseCard
                    episode={ep}
                    badgeText={ep.episodeCode}
                    progressSeconds={watchProgress[ep.id]}
                    isSaved={savedEpisodeIds.includes(ep.id)}
                    isQueued={customQueueIds.includes(ep.id)}
                    isOfflineCached={Boolean(cachedArticles[ep.id])}
                    onCardClick={() => openEpisode(ep.id)}
                    onPlayClick={() =>
                      openPlayer(
                        'video',
                        ep.id,
                        watchProgress[ep.id],
                        sampleEpisodes.map((item) => item.id),
                        'Free Samples'
                      )
                    }
                    onPreviewClick={() =>
                      openPreview(ep, sampleEpisodes, 'Free Samples')
                    }
                    onToggleSave={() => toggleSaveEpisode(ep.id)}
                    onToggleQueue={() => toggleQueueEpisode(ep.id)}
                    onToggleOffline={() => handleToggleOffline(ep)}
                  />
                )}
              />

              {/* Trending Rail */}
              <ArchiveShelfRow
                title="Trending"
                subtitle="Most-read lectures and breakthroughs across the archive this week"
                episodes={trendingEpisodes}
                headerRight={
                  <button
                    type="button"
                    onClick={() => handleSelectSidebarFilter('Trending')}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    Browse All
                    <span className="material-symbols-outlined text-base">
                      chevron_right
                    </span>
                  </button>
                }
                renderCard={(ep, idx) => (
                  <ArchiveShowcaseCard
                    episode={ep}
                    badgeText={`#${idx + 1} Trending`}
                    badgeAccent={idx === 0 ? 'primary' : 'default'}
                    progressSeconds={watchProgress[ep.id]}
                    isSaved={savedEpisodeIds.includes(ep.id)}
                    isQueued={customQueueIds.includes(ep.id)}
                    isOfflineCached={Boolean(cachedArticles[ep.id])}
                    onCardClick={() => openEpisode(ep.id)}
                    onPlayClick={() =>
                      openPlayer(
                        'video',
                        ep.id,
                        watchProgress[ep.id],
                        trendingEpisodes.map((item) => item.id),
                        'Trending'
                      )
                    }
                    onPreviewClick={() =>
                      openPreview(ep, trendingEpisodes, 'Trending')
                    }
                    onToggleSave={() => toggleSaveEpisode(ep.id)}
                    onToggleQueue={() => toggleQueueEpisode(ep.id)}
                    onToggleOffline={() => handleToggleOffline(ep)}
                  />
                )}
              />

              {/* Latest Episodes Rail */}
              <ArchiveShelfRow
                sectionRef={recentSectionRef}
                title="Latest Episodes"
                subtitle="Freshly published research breakdowns and recorded studio briefings"
                episodes={latestEpisodes}
                headerRight={
                  <button
                    type="button"
                    onClick={() => handleSelectSidebarFilter('Latest Episodes')}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    Browse All
                    <span className="material-symbols-outlined text-base">
                      chevron_right
                    </span>
                  </button>
                }
                renderCard={(ep) => (
                  <ArchiveShowcaseCard
                    episode={ep}
                    badgeText={`New · ${ep.episodeCode}`}
                    progressSeconds={watchProgress[ep.id]}
                    isSaved={savedEpisodeIds.includes(ep.id)}
                    isQueued={customQueueIds.includes(ep.id)}
                    isOfflineCached={Boolean(cachedArticles[ep.id])}
                    onCardClick={() => openEpisode(ep.id)}
                    onPlayClick={() =>
                      openPlayer(
                        'video',
                        ep.id,
                        watchProgress[ep.id],
                        latestEpisodes.map((item) => item.id),
                        'Latest Episodes'
                      )
                    }
                    onPreviewClick={() =>
                      openPreview(ep, latestEpisodes, 'Latest Episodes')
                    }
                    onToggleSave={() => toggleSaveEpisode(ep.id)}
                    onToggleQueue={() => toggleQueueEpisode(ep.id)}
                    onToggleOffline={() => handleToggleOffline(ep)}
                    isReminderSet={releaseReminderIds.includes(ep.id)}
                    onToggleReminder={() => toggleReleaseReminder(ep)}
                  />
                )}
              />

              {/* Okkhor Exclusives Carousel */}
              {exclusiveEpisodes.length > 0 && (
                <ArchiveShelfRow
                  title="Okkhor Exclusives"
                  subtitle="Flagship fellow monographs, archival reconstructions, and original studio briefings"
                  episodes={exclusiveEpisodes}
                  headerRight={
                    <button
                      type="button"
                      onClick={() => handleSelectSidebarFilter('Exclusive')}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      Browse Exclusives
                      <span className="material-symbols-outlined text-base">
                        chevron_right
                      </span>
                    </button>
                  }
                  renderCard={(ep) => (
                    <ArchiveShowcaseCard
                      episode={ep}
                      badgeText={ep.episodeCode}
                      progressSeconds={watchProgress[ep.id]}
                      isSaved={savedEpisodeIds.includes(ep.id)}
                      isQueued={customQueueIds.includes(ep.id)}
                      isOfflineCached={Boolean(cachedArticles[ep.id])}
                      isReminderSet={releaseReminderIds.includes(ep.id)}
                      onCardClick={() => openEpisode(ep.id)}
                      onPlayClick={() =>
                        openPlayer(
                          'video',
                          ep.id,
                          watchProgress[ep.id],
                          exclusiveEpisodes.map((item) => item.id),
                          'Okkhor Exclusives'
                        )
                      }
                      onPreviewClick={() =>
                        openPreview(ep, exclusiveEpisodes, 'Okkhor Exclusives')
                      }
                      onToggleSave={() => toggleSaveEpisode(ep.id)}
                      onToggleQueue={() => toggleQueueEpisode(ep.id)}
                      onToggleOffline={() => handleToggleOffline(ep)}
                      onToggleReminder={() => toggleReleaseReminder(ep)}
                    />
                  )}
                />
              )}

              {/* Coming Soon Premieres Carousel */}
              {comingSoonEpisodes.length > 0 && (
                <ArchiveShelfRow
                  title="Coming Soon Premieres"
                  subtitle="Upcoming studio monographs in final peer review — set reminders or preview abstracts"
                  episodes={comingSoonEpisodes}
                  headerRight={
                    <button
                      type="button"
                      onClick={() => handleSelectSidebarFilter('Coming Soon')}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      View Schedule
                      <span className="material-symbols-outlined text-base">
                        chevron_right
                      </span>
                    </button>
                  }
                  renderCard={(ep) => (
                    <ArchiveShowcaseCard
                      episode={ep}
                      badgeText={ep.episodeCode}
                      progressSeconds={watchProgress[ep.id]}
                      isSaved={savedEpisodeIds.includes(ep.id)}
                      isQueued={customQueueIds.includes(ep.id)}
                      isOfflineCached={Boolean(cachedArticles[ep.id])}
                      isReminderSet={releaseReminderIds.includes(ep.id)}
                      onCardClick={() =>
                        openPreview(ep, comingSoonEpisodes, 'Coming Soon Premieres')
                      }
                      onPlayClick={() =>
                        openPreview(ep, comingSoonEpisodes, 'Coming Soon Premieres')
                      }
                      onPreviewClick={() =>
                        openPreview(ep, comingSoonEpisodes, 'Coming Soon Premieres')
                      }
                      onToggleSave={() => toggleSaveEpisode(ep.id)}
                      onToggleQueue={() => toggleQueueEpisode(ep.id)}
                      onToggleOffline={() => handleToggleOffline(ep)}
                      onToggleReminder={() => toggleReleaseReminder(ep)}
                    />
                  )}
                />
              )}

              {/* Energy Science Spotlight */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold font-headline">
                      Energy Science Spotlight
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      Editorial monograph highlight and companion peer study
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-8 rounded-2xl bg-surface-container border border-outline-variant/30 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
                    <div className="md:col-span-5 aspect-[16/10] md:aspect-auto relative min-h-[200px]">
                      <SmartImage
                        src={energySpotlight.image}
                        alt={energySpotlight.title}
                        className="w-full h-full object-cover"
                      />
                      {(() => {
                        const spotBadge = getEpisodeStatusBadge(energySpotlight);
                        return spotBadge ? (
                          <div className="absolute top-3 left-3 z-10">
                            <ThumbnailStatusBadge
                              status={spotBadge.status}
                              releaseWindow={spotBadge.releaseWindow}
                            />
                          </div>
                        ) : null;
                      })()}
                      <ThumbnailProgressOverlay
                        episode={energySpotlight}
                        watchedSeconds={watchProgress[energySpotlight.id]}
                        statusPosition="bottom-left"
                      />
                    </div>
                    <div className="md:col-span-7 p-6 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-[11px] font-bold text-tertiary">
                          <span className="uppercase tracking-widest">
                            Featured Monograph
                          </span>
                          <span aria-hidden="true" className="text-outline">
                            ·
                          </span>
                          <span className="text-on-surface-variant tabular-nums">
                            {energySpotlight.duration}
                          </span>
                        </div>
                        <h3 className="font-headline font-bold text-lg text-on-surface text-balance">
                          {energySpotlight.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {energySpotlight.summary}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            openPlayer(
                              'video',
                              energySpotlight.id,
                              watchProgress[energySpotlight.id]
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-base material-symbols-filled">
                            play_arrow
                          </span>
                          {getEpisodeWatchStats(
                            energySpotlight,
                            watchProgress[energySpotlight.id]
                          ).isInProgress
                            ? `Resume at ${formatTimestamp(watchProgress[energySpotlight.id])}`
                            : 'Watch Episode'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEpisode(energySpotlight.id)}
                          className="px-4 py-2 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold hover:bg-surface-container-highest whitespace-nowrap"
                        >
                          Read Paper
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadEpisodeMonograph(energySpotlight);
                            showToast(
                              `Downloaded printable monograph for ${energySpotlight.episodeCode}.`,
                              'success'
                            );
                          }}
                          className="px-4 py-2 rounded-lg bg-surface-container-low border border-outline-variant/30 text-xs font-bold hover:bg-surface-container-high whitespace-nowrap"
                        >
                          Download Monograph
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex">
                    <div className="w-full">
                      <ArchiveShowcaseCard
                        episode={batterySpotlight}
                        badgeText="Companion Study"
                        badgeAccent="tertiary"
                        progressSeconds={watchProgress[batterySpotlight.id]}
                        isSaved={savedEpisodeIds.includes(batterySpotlight.id)}
                        isQueued={customQueueIds.includes(batterySpotlight.id)}
                        isOfflineCached={Boolean(cachedArticles[batterySpotlight.id])}
                        onCardClick={() => openEpisode(batterySpotlight.id)}
                        onPlayClick={() =>
                          openPlayer(
                            'video',
                            batterySpotlight.id,
                            watchProgress[batterySpotlight.id]
                          )
                        }
                        onPreviewClick={() =>
                          openPreview(
                            batterySpotlight,
                            [energySpotlight, batterySpotlight],
                            'Energy Science Spotlight'
                          )
                        }
                        onToggleSave={() => toggleSaveEpisode(batterySpotlight.id)}
                        onToggleQueue={() => toggleQueueEpisode(batterySpotlight.id)}
                        onToggleOffline={() => handleToggleOffline(batterySpotlight)}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* All 13 Curated Discipline Arrow-Slide Rails */}
              <div className="space-y-9 pb-10">
                {disciplineSections.map((section) => (
                  <ArchiveShelfRow
                    key={section.discipline}
                    title={section.title}
                    subtitle={section.subtitle}
                    episodes={section.episodes}
                    headerRight={
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            const playable = section.episodes.filter((e) => !e.isComingSoon);
                            const starter = playable[0] ?? section.episodes[0];
                            openPlayer(
                              'video',
                              starter.id,
                              watchProgress[starter.id],
                              playable.map((e) => e.id),
                              section.discipline
                            );
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-on-surface hover:border-primary/50 hover:text-primary transition-colors whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-sm material-symbols-filled text-primary">
                            play_arrow
                          </span>
                          Play All
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectSidebarFilter(section.discipline)}
                          className="text-xs font-bold text-primary hover:underline flex items-center gap-1 whitespace-nowrap"
                        >
                          Browse {section.discipline}
                          <span className="material-symbols-outlined text-base">
                            chevron_right
                          </span>
                        </button>
                      </div>
                    }
                    renderCard={(ep) => (
                      <ArchiveShowcaseCard
                        episode={ep}
                        badgeText={ep.episodeCode}
                        progressSeconds={watchProgress[ep.id]}
                        isSaved={savedEpisodeIds.includes(ep.id)}
                        isQueued={customQueueIds.includes(ep.id)}
                        isOfflineCached={Boolean(cachedArticles[ep.id])}
                        isReminderSet={releaseReminderIds.includes(ep.id)}
                        onCardClick={() =>
                          ep.isComingSoon
                            ? openPreview(ep, section.episodes, section.discipline)
                            : openEpisode(ep.id)
                        }
                        onPlayClick={() =>
                          openPlayer(
                            'video',
                            ep.id,
                            watchProgress[ep.id],
                            section.episodes.filter((e) => !e.isComingSoon).map((e) => e.id),
                            section.discipline
                          )
                        }
                        onPreviewClick={() =>
                          openPreview(ep, section.episodes, section.discipline)
                        }
                        onToggleSave={() => toggleSaveEpisode(ep.id)}
                        onToggleQueue={() => toggleQueueEpisode(ep.id)}
                        onToggleOffline={() => handleToggleOffline(ep)}
                        onToggleReminder={() => toggleReleaseReminder(ep)}
                      />
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Floating Back-to-Top Button */}
      {showBackToTop && !previewEpisode && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-surface-container-high/95 backdrop-blur-md border border-outline-variant/40 text-xs font-bold text-on-surface shadow-xl hover:border-primary/60 hover:text-primary transition-all"
        >
          <span className="material-symbols-outlined text-base">arrow_upward</span>
          <span>Top</span>
        </button>
      )}

      {/* Netflix-Style Quick-Peek Preview Modal with Row Prev/Next Arrows */}
      {previewContext && previewEpisode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick preview of ${previewEpisode.title}`}
          onClick={() => setPreviewContext(null)}
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-okkhor-fade-in"
        >
          <div
            ref={previewModalScrollRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2xl bg-surface-container border border-outline-variant/35 shadow-2xl my-auto"
          >
            <div className="aspect-[16/9] relative bg-black">
              <SmartImage
                src={previewEpisode.image}
                alt={previewEpisode.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-black/35 to-black/25" />

              {previewContext.list.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewContext((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                (prev.index - 1 + prev.list.length) %
                                prev.list.length,
                            }
                          : null
                      )
                    }
                    aria-label="Previous preview monograph"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 text-white hover:bg-primary hover:text-on-primary flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-xl">
                      chevron_left
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewContext((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index + 1) % prev.list.length,
                            }
                          : null
                      )
                    }
                    aria-label="Next preview monograph"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 text-white hover:bg-primary hover:text-on-primary flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-xl">
                      chevron_right
                    </span>
                  </button>
                </>
              )}

              <div className="absolute top-3 left-4 flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-black/70 text-white/90 text-[11px] font-semibold backdrop-blur-sm tabular-nums">
                  {previewContext.label} · {previewContext.index + 1} of{' '}
                  {previewContext.list.length}
                </span>
                {(() => {
                  const previewBadge = getEpisodeStatusBadge(previewEpisode);
                  return previewBadge ? (
                    <ThumbnailStatusBadge
                      status={previewBadge.status}
                      releaseWindow={previewBadge.releaseWindow}
                      showReleaseWindow
                    />
                  ) : null;
                })()}
              </div>

              <button
                type="button"
                onClick={() => setPreviewContext(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 text-white hover:bg-primary hover:text-on-primary flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>

              <div className="absolute bottom-4 left-6 right-6 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/90">
                  <span className="px-2 py-0.5 rounded bg-primary text-on-primary text-[10px] uppercase tracking-wider">
                    {previewEpisode.episodeCode}
                  </span>
                  <span>{previewEpisode.discipline}</span>
                  <span aria-hidden="true">·</span>
                  <span>{previewEpisode.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {previewEpisode.duration} · {previewEpisode.rating.toFixed(1)} ★ ·{' '}
                    {previewEpisode.reads} reads
                    {(() => {
                      const previewStats = getEpisodeWatchStats(
                        previewEpisode,
                        watchProgress[previewEpisode.id]
                      );
                      if (previewStats.isCompleted) return ' · Watched';
                      if (previewStats.isInProgress) return ` · ${previewStats.percent}% watched`;
                      return '';
                    })()}
                  </span>
                </div>
                <h2 className="font-headline font-extrabold text-xl sm:text-2xl text-white leading-snug text-balance">
                  {previewEpisode.title}
                </h2>
              </div>

              <ThumbnailProgressOverlay
                episode={previewEpisode}
                watchedSeconds={watchProgress[previewEpisode.id]}
                showStatusTag={false}
                barHeightClass="h-1.5"
              />
            </div>

            <div className="p-6 space-y-5">
              {previewEpisode.subtitle && (
                <p className="text-xs font-semibold text-primary">
                  {previewEpisode.subtitle}
                </p>
              )}

              <p className="text-sm text-on-surface-variant leading-relaxed">
                {previewEpisode.summary}
              </p>

              <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                <span>Authored by</span>
                <button
                  type="button"
                  onClick={() => {
                    const sid = previewEpisode.scholarId;
                    setPreviewContext(null);
                    navigate('scholars', { transition: 'push', scholarId: sid });
                  }}
                  className="font-bold text-on-surface hover:text-primary hover:underline"
                >
                  {previewEpisode.authors}
                </button>
                <span aria-hidden="true">·</span>
                <span>{previewEpisode.date}</span>
              </div>

              {previewEpisode.keyTakeaways.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-outline-variant/20">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-outline">
                    Key Takeaways
                  </p>
                  <ul className="space-y-1.5 text-xs text-on-surface-variant">
                    {previewEpisode.keyTakeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-0.5">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {previewEpisode.isComingSoon ? (
                  <button
                    type="button"
                    onClick={() => toggleReleaseReminder(previewEpisode)}
                    aria-pressed={releaseReminderIds.includes(previewEpisode.id)}
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      releaseReminderIds.includes(previewEpisode.id)
                        ? 'bg-indigo-600 text-white border border-indigo-400/50'
                        : 'bg-primary text-on-primary hover:opacity-95'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-base ${
                        releaseReminderIds.includes(previewEpisode.id)
                          ? 'material-symbols-filled'
                          : ''
                      }`}
                    >
                      {releaseReminderIds.includes(previewEpisode.id)
                        ? 'notifications_active'
                        : 'notifications'}
                    </span>
                    {releaseReminderIds.includes(previewEpisode.id)
                      ? `Reminder Set (${previewEpisode.releaseWindow ?? 'Upcoming'})`
                      : `Notify Me (${previewEpisode.releaseWindow ?? 'Coming Soon'})`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const epId = previewEpisode.id;
                      const watched = watchProgress[epId];
                      const playlistIds = previewContext.list
                        .filter((e) => !e.isComingSoon)
                        .map((e) => e.id);
                      const playlistLabel = previewContext.label;
                      setPreviewContext(null);
                      openPlayer('video', epId, watched, playlistIds, playlistLabel);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-base material-symbols-filled">
                      play_arrow
                    </span>
                    {(watchProgress[previewEpisode.id] ?? 0) > 0 &&
                    !isEpisodeWatched(previewEpisode, watchProgress[previewEpisode.id])
                      ? `Resume (${formatTimestamp(watchProgress[previewEpisode.id])})`
                      : 'Watch Episode'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const epId = previewEpisode.id;
                    setPreviewContext(null);
                    openEpisode(epId);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-xs font-bold hover:bg-surface-container-highest whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-base">menu_book</span>
                  Read Paper
                </button>

                <button
                  type="button"
                  onClick={() => toggleSaveEpisode(previewEpisode.id)}
                  aria-pressed={savedEpisodeIds.includes(previewEpisode.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-bold hover:border-primary/50 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-base text-primary">
                    {savedEpisodeIds.includes(previewEpisode.id)
                      ? 'bookmark_added'
                      : 'bookmark_add'}
                  </span>
                  {savedEpisodeIds.includes(previewEpisode.id) ? 'Saved' : 'Save'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleQueueEpisode(previewEpisode.id)}
                  aria-pressed={customQueueIds.includes(previewEpisode.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-bold hover:border-primary/50 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-base text-tertiary">
                    {customQueueIds.includes(previewEpisode.id)
                      ? 'playlist_add_check'
                      : 'playlist_add'}
                  </span>
                  {customQueueIds.includes(previewEpisode.id) ? 'Queued' : 'Queue'}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleOffline(previewEpisode)}
                  aria-pressed={Boolean(cachedArticles[previewEpisode.id])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-bold hover:border-primary/50 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-base text-emerald-500">
                    {cachedArticles[previewEpisode.id]
                      ? 'offline_pin'
                      : 'download_for_offline'}
                  </span>
                  {cachedArticles[previewEpisode.id] ? 'Offline' : 'Save Offline'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const currentlyWatched = isEpisodeWatched(
                      previewEpisode,
                      watchProgress[previewEpisode.id]
                    );
                    updateWatchProgress(
                      previewEpisode.id,
                      currentlyWatched ? 0 : previewEpisode.audioDurationSeconds
                    );
                    showToast(
                      currentlyWatched
                        ? `Marked ${previewEpisode.episodeCode} as unwatched.`
                        : `Marked ${previewEpisode.episodeCode} as watched.`,
                      'info'
                    );
                  }}
                  aria-pressed={isEpisodeWatched(
                    previewEpisode,
                    watchProgress[previewEpisode.id]
                  )}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-bold hover:border-primary/50 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-base text-emerald-500">
                    {isEpisodeWatched(previewEpisode, watchProgress[previewEpisode.id])
                      ? 'check_circle'
                      : 'radio_button_unchecked'}
                  </span>
                  {isEpisodeWatched(previewEpisode, watchProgress[previewEpisode.id])
                    ? 'Watched'
                    : 'Mark Watched'}
                </button>
              </div>

              {previewRelated.length > 0 && (
                <div className="pt-5 border-t border-outline-variant/25 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-headline font-extrabold text-base text-on-surface">
                        More Like This
                      </h3>
                      <p className="text-[11px] text-on-surface-variant">
                        Related monographs in {previewEpisode.discipline} &amp;{' '}
                        {previewEpisode.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const targetDiscipline = previewEpisode.discipline;
                        setPreviewContext(null);
                        handleSelectSidebarFilter(targetDiscipline);
                      }}
                      className="text-xs font-bold text-primary hover:underline whitespace-nowrap"
                    >
                      Explore {previewEpisode.discipline}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {previewRelated.map(({ episode: rel, matchReason }) => {
                      const relQueued = customQueueIds.includes(rel.id);
                      return (
                        <div
                          key={rel.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            const relatedList = [
                              rel,
                              ...previewRelated
                                .map((r) => r.episode)
                                .filter((item) => item.id !== rel.id),
                            ];
                            openPreview(rel, relatedList, 'More Like This');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              const relatedList = [
                                rel,
                                ...previewRelated
                                  .map((r) => r.episode)
                                  .filter((item) => item.id !== rel.id),
                              ];
                              openPreview(rel, relatedList, 'More Like This');
                            }
                          }}
                          className="group/rel cursor-pointer rounded-xl bg-surface-container-low border border-outline-variant/25 overflow-hidden hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all flex flex-col"
                        >
                          <div className="aspect-[16/10] relative overflow-hidden bg-black">
                            <SmartImage
                              src={rel.image}
                              alt={rel.title}
                              className="w-full h-full object-cover group-hover/rel:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />
                            <div className="absolute top-2 left-2 z-10 flex flex-wrap items-center gap-1 max-w-[calc(100%-3rem)]">
                              <span className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-bold uppercase tracking-wider">
                                {rel.episodeCode}
                              </span>
                              {(() => {
                                const relBadge = getEpisodeStatusBadge(rel);
                                return relBadge ? (
                                  <ThumbnailStatusBadge
                                    status={relBadge.status}
                                    releaseWindow={relBadge.releaseWindow}
                                    compact
                                  />
                                ) : null;
                              })()}
                            </div>
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={
                                  relQueued
                                    ? `Remove ${rel.title} from Up Next Queue`
                                    : `Add ${rel.title} to Up Next Queue`
                                }
                                title={relQueued ? 'In Queue' : 'Add to Queue'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleQueueEpisode(rel.id);
                                }}
                                className={`w-6 h-6 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors ${
                                  relQueued
                                    ? 'bg-tertiary text-on-tertiary'
                                    : 'bg-black/70 text-white hover:bg-primary hover:text-on-primary'
                                }`}
                              >
                                <span className="material-symbols-outlined text-xs">
                                  {relQueued ? 'playlist_add_check' : 'playlist_add'}
                                </span>
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label={`Watch ${rel.title}`}
                              title="Watch Episode"
                              onClick={(e) => {
                                e.stopPropagation();
                                const playlistIds = previewRelated.map((r) => r.episode.id);
                                setPreviewContext(null);
                                openPlayer(
                                  'video',
                                  rel.id,
                                  watchProgress[rel.id],
                                  playlistIds,
                                  `More Like ${previewEpisode.episodeCode}`
                                );
                              }}
                              className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/80 text-white border border-white/25 flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover/rel:opacity-100 hover:bg-primary hover:text-on-primary transition-all"
                            >
                              <span className="material-symbols-outlined text-base material-symbols-filled">
                                play_arrow
                              </span>
                            </button>

                            <ThumbnailProgressOverlay
                              episode={rel}
                              watchedSeconds={watchProgress[rel.id]}
                              statusPosition="bottom-left"
                              barHeightClass="h-1"
                            />
                          </div>

                          <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                            <div className="space-y-1">
                              <div className="text-[10px] font-semibold text-primary truncate">
                                {matchReason}
                              </div>
                              <h4 className="font-headline font-bold text-xs text-on-surface line-clamp-2 group-hover/rel:text-primary transition-colors leading-snug">
                                {rel.title}
                              </h4>
                              <p className="text-[11px] text-on-surface-variant line-clamp-2 leading-relaxed">
                                {rel.summary}
                              </p>
                            </div>
                            <div className="pt-1.5 border-t border-outline-variant/20 flex items-center justify-between text-[10px] text-on-surface-variant tabular-nums">
                              <span>
                                {rel.duration} · {rel.difficulty}
                              </span>
                              <span>{rel.rating.toFixed(1)} ★</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

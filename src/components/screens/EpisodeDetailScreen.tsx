import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Episode } from '../../types/okkhor';
import {
  downloadEpisodeBibtex,
  downloadEpisodeMonograph,
  formatTimestamp,
} from '../../utils/fileExports';
import { formatCacheBytes } from '../../utils/offlineArticleDb';
import { generateWatchPartyCode } from '../../utils/mockWatchPartySocket';
import { getRelatedEpisodes } from '../../utils/recommendations';
import { ScholarAvatar } from '../ScholarAvatar';
import { SmartImage } from '../SmartImage';
import { ThumbnailProgressOverlay } from '../ThumbnailProgressOverlay';
import { ThumbnailStatusBadge, getEpisodeStatusBadge } from '../ThumbnailStatusBadge';

type ArticleTextSize = 'small' | 'medium' | 'large';

const TEXT_SIZE_STORAGE_KEY = 'okkhor-article-text-size';
const SCHOLARLY_WORDS_PER_MINUTE = 200;

function calculateArticleReadingStats(episode: Episode): {
  wordCount: number;
  minutes: number;
  label: string;
} {
  const textParts: string[] = [
    episode.title,
    episode.subtitle ?? '',
    episode.summary,
    ...episode.keyTakeaways,
    ...episode.sections.flatMap((sec) => [
      sec.heading,
      sec.body,
      sec.banglaNote ?? '',
      sec.citation ?? '',
    ]),
  ];

  const wordCount = textParts
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const minutes = Math.max(1, Math.ceil(wordCount / SCHOLARLY_WORDS_PER_MINUTE));
  return {
    wordCount,
    minutes,
    label: `${minutes} min read`,
  };
}

const TEXT_SIZE_OPTIONS: { value: ArticleTextSize; label: string; shortLabel: string }[] = [
  { value: 'small', label: 'Small', shortLabel: 'A-' },
  { value: 'medium', label: 'Medium', shortLabel: 'A' },
  { value: 'large', label: 'Large', shortLabel: 'A+' },
];

const TEXT_SIZE_STYLES: Record<
  ArticleTextSize,
  {
    abstractHeading: string;
    sectionHeading: string;
    body: string;
    takeaway: string;
    bangla: string;
    citation: string;
  }
> = {
  small: {
    abstractHeading: 'text-lg',
    sectionHeading: 'text-base',
    body: 'text-xs sm:text-sm leading-relaxed',
    takeaway: 'text-xs leading-relaxed',
    bangla: 'text-xs leading-relaxed',
    citation: 'text-[11px]',
  },
  medium: {
    abstractHeading: 'text-xl',
    sectionHeading: 'text-lg',
    body: 'text-sm sm:text-base leading-relaxed',
    takeaway: 'text-sm leading-relaxed',
    bangla: 'text-sm leading-relaxed',
    citation: 'text-xs',
  },
  large: {
    abstractHeading: 'text-2xl',
    sectionHeading: 'text-xl',
    body: 'text-base sm:text-lg leading-loose',
    takeaway: 'text-base leading-relaxed',
    bangla: 'text-base leading-relaxed',
    citation: 'text-sm',
  },
};

function getInitialTextSize(): ArticleTextSize {
  if (typeof window === 'undefined') return 'medium';
  try {
    const stored = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    if (stored === 'small' || stored === 'medium' || stored === 'large') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'medium';
}

export const EpisodeDetailScreen: React.FC = () => {
  const {
    navigate,
    selectedEpisode,
    episodes,
    scholars,
    savedEpisodeIds,
    toggleSaveEpisode,
    cachedArticles,
    offlineDownloadProgress,
    isOnline,
    isOfflineStorageAvailable,
    cacheEpisodeForOffline,
    removeOfflineEpisode,
    watchProgress,
    watchPartyRoomId,
    setWatchPartyRoomId,
    openPlayer,
    showToast,
    user,
    unreadCount,
  } = useApp();

  const horizonsRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const [readingProgress, setReadingProgress] = useState(0);
  const [showReadingStrip, setShowReadingStrip] = useState(false);
  const [activeSectionTitle, setActiveSectionTitle] = useState('Executive Abstract');
  const [isUpdatingCache, setIsUpdatingCache] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'shared'>('idle');
  const [articleTextSize, setArticleTextSize] = useState<ArticleTextSize>(getInitialTextSize);
  const shareResetTimerRef = useRef<number | null>(null);

  const textStyles = TEXT_SIZE_STYLES[articleTextSize];

  const handleSelectTextSize = (size: ArticleTextSize) => {
    setArticleTextSize(size);
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, size);
    } catch {
      // Ignore storage access errors
    }
  };

  useEffect(() => {
    setShareStatus('idle');
    return () => {
      if (shareResetTimerRef.current !== null) {
        window.clearTimeout(shareResetTimerRef.current);
      }
    };
  }, [selectedEpisode.id]);

  const getArticleShareUrl = (): string => {
    const url = new URL(window.location.href);
    url.searchParams.set('episode', selectedEpisode.id);
    url.hash = '';
    return url.toString();
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to execCommand fallback
      }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  const markShareFeedback = (status: 'copied' | 'shared') => {
    setShareStatus(status);
    if (shareResetTimerRef.current !== null) {
      window.clearTimeout(shareResetTimerRef.current);
    }
    shareResetTimerRef.current = window.setTimeout(() => {
      setShareStatus('idle');
    }, 2200);
  };

  const handleShareArticle = async () => {
    const shareUrl = getArticleShareUrl();
    const shareData = {
      title: `${selectedEpisode.title} — Okkhor`,
      text: `${selectedEpisode.episodeCode}: ${selectedEpisode.summary}`,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        markShareFeedback('shared');
        showToast(`Shared "${selectedEpisode.title}".`, 'success');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fallback to clipboard copy when native share is unavailable/blocked in frame
      }
    }

    const copied = await copyTextToClipboard(shareUrl);
    if (copied) {
      markShareFeedback('copied');
      showToast(`Copied article URL for ${selectedEpisode.episodeCode} to clipboard.`, 'success');
    } else {
      showToast('Unable to access clipboard in this browser context.', 'warning');
    }
  };

  const isSaved = savedEpisodeIds.includes(selectedEpisode.id);
  const currentCachedRecord = cachedArticles[selectedEpisode.id];
  const isCachedOffline = Boolean(currentCachedRecord);
  const downloadPercent = offlineDownloadProgress[selectedEpisode.id];
  const isDownloadingOffline = isUpdatingCache || downloadPercent !== undefined;

  const [cachedPosterUrl, setCachedPosterUrl] = useState<string | null>(null);
  useEffect(() => {
    const blob = currentCachedRecord?.posterBlob;
    if (!blob) {
      setCachedPosterUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setCachedPosterUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [currentCachedRecord?.posterBlob]);

  const cachedList = useMemo(
    () => Object.values(cachedArticles).sort((a, b) => b.cachedAt - a.cachedAt),
    [cachedArticles]
  );
  const totalCachedBytes = useMemo(
    () => cachedList.reduce((sum, item) => sum + item.sizeBytes, 0),
    [cachedList]
  );

  const handleToggleOfflineCache = async () => {
    if (!isOfflineStorageAvailable || isDownloadingOffline) return;
    setIsUpdatingCache(true);
    try {
      if (isCachedOffline) {
        await removeOfflineEpisode(selectedEpisode.id);
      } else {
        await cacheEpisodeForOffline(selectedEpisode);
      }
    } finally {
      setIsUpdatingCache(false);
    }
  };

  const leadScholar =
    scholars.find((s) => s.id === selectedEpisode.scholarId) ?? scholars[0];

  const watchedSeconds = watchProgress[selectedEpisode.id] ?? 0;
  const totalMediaSeconds = Math.max(60, selectedEpisode.audioDurationSeconds);
  const watchProgressPct = Math.min(100, Math.round((watchedSeconds / totalMediaSeconds) * 100));
  const hasResumePoint = watchedSeconds > 5 && watchProgressPct < 96;
  const remainingMediaSeconds = Math.max(0, totalMediaSeconds - watchedSeconds);

  const readingStats = useMemo(
    () => calculateArticleReadingStats(selectedEpisode),
    [selectedEpisode]
  );

  const remainingMinutes =
    readingProgress >= 100
      ? 0
      : Math.max(1, Math.ceil(readingStats.minutes * (1 - readingProgress / 100)));

  useEffect(() => {
    setReadingProgress(0);
    setShowReadingStrip(false);
    setActiveSectionTitle('Executive Abstract');

    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const scrollY = window.scrollY;
      const docScrollable = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );

      let targetEnd = docScrollable;
      if (articleRef.current) {
        const rect = articleRef.current.getBoundingClientRect();
        const articleBottom = rect.bottom + scrollY - window.innerHeight * 0.65;
        targetEnd = Math.min(docScrollable, Math.max(1, articleBottom));
      }

      const nextProgress = Math.min(
        100,
        Math.max(0, Math.round((scrollY / targetEnd) * 100))
      );
      setReadingProgress(nextProgress);
      setShowReadingStrip(scrollY > 140);

      // Determine currently active scholarly section
      let currentLabel = 'Executive Abstract';
      for (const sec of selectedEpisode.sections) {
        const el = sectionRefs.current[sec.id];
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 160) {
            currentLabel = sec.heading;
          }
        }
      }
      setActiveSectionTitle(currentLabel);
    };

    const handleScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [selectedEpisode.id, selectedEpisode.sections]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 50);
    return () => window.clearTimeout(timer);
  }, [articleTextSize]);

  const relatedSuggestions = useMemo(
    () => getRelatedEpisodes(selectedEpisode, episodes, 8),
    [selectedEpisode, episodes]
  );

  const scrollHorizons = (dir: 'left' | 'right') => {
    if (!horizonsRef.current) return;
    horizonsRef.current.scrollBy({
      left: dir === 'left' ? -320 : 320,
      behavior: 'smooth',
    });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Viewport Reading Progress Bar */}
      <div
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={readingProgress}
        className="fixed top-0 inset-x-0 z-[60] h-[3px] bg-surface-container-highest/70 pointer-events-none"
      >
        <div
          className="h-full bg-gradient-to-r from-primary via-primary-container to-tertiary transition-[width] duration-150 ease-out shadow-[0_0_10px_rgba(173,198,255,0.6)]"
          style={{ width: `${readingProgress}%` }}
        />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-50 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <span
            onClick={() => navigate('archive', { transition: 'push_back' })}
            className="cursor-pointer text-xl font-extrabold font-headline tracking-tight text-on-surface"
          >
            Okkhor
          </span>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-on-surface-variant">
            <a
              href="#all-episodes"
              onClick={(e) => {
                e.preventDefault();
                navigate('archive', { transition: 'push_back' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              All Episodes
            </a>
            <a
              href="#scholers"
              onClick={(e) => {
                e.preventDefault();
                navigate('scholars', { transition: 'push' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              Scholers
            </a>
            <button
              type="button"
              onClick={() => navigate('community', { transition: 'none' })}
              className="hover:text-on-surface transition-colors"
            >
              Community
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('appearance-settings', { transition: 'push' })}
            aria-label="Appearance settings"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined" data-icon="settings">
              settings
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('notifications', { transition: 'push' })}
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined" data-icon="notifications">
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('profile', { transition: 'push' })}
            aria-label="Open profile"
            className="ml-1"
          >
            <ScholarAvatar
              name={user.name}
              initials={user.avatarInitials}
              size="sm"
            />
          </button>
        </div>
      </header>

      {/* Sticky Reading Context Ribbon (appears while reading down the manuscript) */}
      <div
        className={`sticky top-16 z-40 transition-all duration-200 overflow-hidden border-b ${
          showReadingStrip
            ? 'max-h-14 opacity-100 bg-surface-container-low/95 backdrop-blur-md border-outline-variant/25'
            : 'max-h-0 opacity-0 border-transparent pointer-events-none'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-bold uppercase tracking-wider shrink-0">
              {selectedEpisode.episodeCode}
            </span>
            <span className="font-headline font-semibold text-on-surface truncate">
              {selectedEpisode.title}
            </span>
            <span className="hidden md:inline text-outline">•</span>
            <span className="hidden md:inline text-on-surface-variant truncate">
              {activeSectionTitle}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-on-surface-variant font-mono text-[11px]">
              {readingProgress >= 100 ? (
                <span className="text-tertiary font-semibold">Completed</span>
              ) : (
                `${remainingMinutes}m left`
              )}
            </span>
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-20 h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-tertiary transition-[width] duration-150"
                  style={{ width: `${readingProgress}%` }}
                />
              </div>
              <span className="font-mono font-bold text-primary w-8 text-right">
                {readingProgress}%
              </span>
            </div>
            <div
              role="group"
              aria-label="Quick text size toggle"
              className="hidden sm:flex items-center rounded-lg bg-surface-container border border-outline-variant/30 p-0.5"
            >
              {TEXT_SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectTextSize(opt.value)}
                  aria-pressed={articleTextSize === opt.value}
                  title={`${opt.label} text size`}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                    articleTextSize === opt.value
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleShareArticle}
              aria-label="Share article"
              title="Share article"
              className={`p-1 rounded hover:bg-surface-container-high transition-colors ${
                shareStatus !== 'idle'
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">
                {shareStatus !== 'idle' ? 'check' : 'share'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Scroll to top"
              className="p-1 rounded hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-base">vertical_align_top</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Hero Media Banner */}
        <section className="rounded-2xl overflow-hidden bg-surface-container border border-outline-variant/30 shadow-2xl">
          <div
            onClick={() => openPlayer('video', selectedEpisode.id)}
            className="group relative h-64 sm:h-80 lg:h-96 cursor-pointer overflow-hidden"
          >
            <SmartImage
              src={(!isOnline && cachedPosterUrl) ? cachedPosterUrl : selectedEpisode.image}
              alt={selectedEpisode.title}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-[#10141a]/50 to-black/15" />

            {/* Subtle Center Cinema Play Trigger on Hero */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/55 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-2xl group-hover:scale-110 group-hover:bg-primary group-hover:border-primary transition-all duration-300">
                <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1">
                  play_arrow
                </span>
              </div>
            </div>

            <div className="absolute bottom-6 left-6 right-6 space-y-3 text-white">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
                <span className="px-2.5 py-0.5 rounded bg-primary text-on-primary">
                  {selectedEpisode.episodeCode}
                </span>
                {(() => {
                  const heroBadge = getEpisodeStatusBadge(selectedEpisode);
                  return heroBadge ? (
                    <ThumbnailStatusBadge
                      status={heroBadge.status}
                      releaseWindow={heroBadge.releaseWindow}
                      showReleaseWindow
                    />
                  ) : null;
                })()}
                <span className="px-2.5 py-0.5 rounded bg-white/15 backdrop-blur-sm">
                  {selectedEpisode.discipline}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/15 backdrop-blur-sm">
                  <span className="material-symbols-outlined text-[13px]">schedule</span>
                  {readingStats.label}
                </span>
                <span className="text-slate-300">
                  {selectedEpisode.duration} lecture • {selectedEpisode.date}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold font-headline tracking-tight leading-tight">
                {selectedEpisode.title}
              </h1>
              {selectedEpisode.subtitle && (
                <p className="text-sm text-slate-200 max-w-3xl">{selectedEpisode.subtitle}</p>
              )}
            </div>

            {/* Netflix-style Watch Progress Bar along Hero Bottom Edge */}
            <ThumbnailProgressOverlay
              episode={selectedEpisode}
              watchedSeconds={watchProgress[selectedEpisode.id]}
              showStatusTag={false}
              barHeightClass="h-1.5"
            />
          </div>

          {/* Action Bar */}
          <div className="p-5 sm:px-6 bg-surface-container-low border-t border-outline-variant/25 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => openPlayer('video', selectedEpisode.id)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-bold shadow-lg shadow-primary/20 flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all"
              >
                <span className="material-symbols-outlined material-symbols-filled text-xl">
                  play_arrow
                </span>
                <span>{hasResumePoint ? 'Resume Episode' : 'Start Episode'}</span>
                {hasResumePoint && (
                  <span className="ml-1 px-2 py-0.5 rounded-md bg-black/20 text-[11px] font-mono">
                    {formatTimestamp(remainingMediaSeconds)} left
                  </span>
                )}
              </button>

              {hasResumePoint && (
                <button
                  type="button"
                  onClick={() => openPlayer('video', selectedEpisode.id, 0)}
                  title="Restart episode from 00:00"
                  aria-label="Restart episode from beginning"
                  className="px-3 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold text-on-surface hover:text-primary transition-colors flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">replay</span>
                  <span className="hidden sm:inline">Restart</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openPlayer('audio', selectedEpisode.id)}
                title="Listen to Lossless Audio"
                aria-label="Open Audio Player"
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold text-on-surface hover:text-tertiary transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-lg text-tertiary">headphones</span>
                <span>Audio</span>
              </button>

              <button
                type="button"
                onClick={() => openPlayer('transcript', selectedEpisode.id)}
                title="Open Interactive Transcript Reader"
                aria-label="Open Transcript Reader"
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold text-on-surface hover:text-primary transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-lg text-primary">article</span>
                <span>Transcript</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const room = watchPartyRoomId || generateWatchPartyCode();
                  setWatchPartyRoomId(room);
                  openPlayer('video', selectedEpisode.id, undefined, undefined, undefined, {
                    watchPartyRoomId: room,
                    companionTab: 'party',
                  });
                }}
                title="Start a Shared Viewing Session with Live Chat"
                aria-label="Start Watch Together session"
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold text-on-surface hover:border-primary/50 hover:text-primary transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg text-primary">groups</span>
                <span>{watchPartyRoomId ? `Join ${watchPartyRoomId}` : 'Watch Together'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => toggleSaveEpisode(selectedEpisode.id)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  isSaved
                    ? 'bg-primary/15 border-primary/40 text-primary'
                    : 'bg-surface-container-high border-outline-variant/35 text-on-surface hover:bg-surface-container-highest'
                }`}
              >
                <span className="material-symbols-outlined text-base">
                  {isSaved ? 'bookmark_added' : 'bookmark_add'}
                </span>
                {isSaved ? 'Saved in Library' : 'Save to Library'}
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={isCachedOffline}
                aria-label="Available Offline"
                disabled={!isOfflineStorageAvailable || isDownloadingOffline}
                onClick={handleToggleOfflineCache}
                title={
                  isCachedOffline
                    ? 'Remove local video & manuscript cache'
                    : 'Download video & manuscript locally for offline viewing'
                }
                className={`relative overflow-hidden px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2.5 transition-colors disabled:opacity-70 cursor-pointer whitespace-nowrap ${
                  isCachedOffline
                    ? 'bg-tertiary/15 border-tertiary/45 text-tertiary'
                    : isDownloadingOffline
                      ? 'bg-primary/10 border-primary/40 text-primary'
                      : 'bg-surface-container-high border-outline-variant/35 text-on-surface hover:bg-surface-container-highest'
                }`}
              >
                <span className="material-symbols-outlined text-base">
                  {isDownloadingOffline
                    ? 'downloading'
                    : isCachedOffline
                      ? 'offline_pin'
                      : 'download_for_offline'}
                </span>
                <span>
                  {isDownloadingOffline
                    ? `Downloading ${downloadPercent ?? 0}%`
                    : 'Available Offline'}
                </span>
                {isCachedOffline && currentCachedRecord && !isDownloadingOffline && (
                  <span className="text-[11px] font-mono opacity-80 tabular-nums">
                    · {formatCacheBytes(currentCachedRecord.sizeBytes)}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                    isCachedOffline
                      ? 'bg-tertiary'
                      : isDownloadingOffline
                        ? 'bg-primary/60'
                        : 'bg-outline-variant/60'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                      isCachedOffline ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                {isDownloadingOffline && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-0.5 bg-primary transition-[width] duration-150"
                    style={{ width: `${downloadPercent ?? 10}%` }}
                  />
                )}
              </button>
              <button
                type="button"
                onClick={handleShareArticle}
                aria-label="Share article link"
                className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  shareStatus !== 'idle'
                    ? 'bg-primary/15 border-primary/40 text-primary'
                    : 'bg-surface-container-high border-outline-variant/35 text-on-surface hover:bg-surface-container-highest'
                }`}
              >
                <span className="material-symbols-outlined text-base">
                  {shareStatus !== 'idle' ? 'check' : 'share'}
                </span>
                {shareStatus === 'copied'
                  ? 'Link Copied'
                  : shareStatus === 'shared'
                    ? 'Shared'
                    : 'Share'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const bib = downloadEpisodeBibtex(selectedEpisode);
                  navigator.clipboard?.writeText(bib).catch(() => {});
                  showToast(
                    `Downloaded ${selectedEpisode.episodeCode} BibTeX (.bib) & copied citation.`,
                    'success'
                  );
                }}
                className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold flex items-center gap-1.5 hover:bg-surface-container-highest"
              >
                <span className="material-symbols-outlined text-base">format_quote</span>
                Cite (.bib)
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadEpisodeMonograph(selectedEpisode);
                  showToast(`Downloaded printable monograph for ${selectedEpisode.episodeCode}.`, 'success');
                }}
                className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold flex items-center gap-1.5 hover:bg-surface-container-highest"
              >
                <span className="material-symbols-outlined text-base">download</span>
                Download Monograph
              </button>
            </div>
          </div>
        </section>

        {/* Two-Column Manuscript & Scholar Dossier */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div ref={articleRef} className="lg:col-span-8 space-y-6">
            {watchPartyRoomId && (
              <div className="px-4 py-3 rounded-xl bg-primary/12 border border-primary/35 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 text-on-surface">
                  <span className="material-symbols-outlined text-lg text-primary shrink-0">
                    groups
                  </span>
                  <span>
                    Shared Watch Party <strong className="font-mono">{watchPartyRoomId}</strong> is
                    ready for synchronized playback &amp; live chat.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openPlayer('video', selectedEpisode.id, undefined, undefined, undefined, {
                        watchPartyRoomId,
                        companionTab: 'party',
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
                  >
                    Join Session
                  </button>
                  <button
                    type="button"
                    onClick={() => setWatchPartyRoomId(null)}
                    aria-label="Dismiss watch party invite"
                    className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-base">close</span>
                  </button>
                </div>
              </div>
            )}
            {!isOnline && isCachedOffline && (
              <div className="px-4 py-3 rounded-xl bg-tertiary/15 border border-tertiary/35 flex items-center gap-3 text-xs text-tertiary">
                <span className="material-symbols-outlined text-lg shrink-0">offline_pin</span>
                <span>
                  Playing &amp; reading offline video bundle loaded from local IndexedDB storage (
                  {formatCacheBytes(currentCachedRecord.sizeBytes)}).
                </span>
              </div>
            )}
            <div className="p-6 rounded-2xl bg-surface-container border border-outline-variant/25 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className={`font-headline font-bold ${textStyles.abstractHeading}`}>
                    Executive Abstract
                  </h2>
                  <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-primary">
                      auto_stories
                    </span>
                    <span>
                      {readingStats.wordCount.toLocaleString()} words • {readingStats.label}
                    </span>
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Text size adjustment"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/30"
                >
                  <span className="pl-2 pr-1 text-[11px] font-semibold text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm text-primary">
                      format_size
                    </span>
                    <span className="hidden sm:inline">Text Size</span>
                  </span>
                  {TEXT_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectTextSize(opt.value)}
                      aria-pressed={articleTextSize === opt.value}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                        articleTextSize === opt.value
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className={`${textStyles.body} text-on-surface-variant`}>
                {selectedEpisode.summary}
              </p>
              <div className="pt-3 border-t border-outline-variant/20 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-tertiary">
                  Key Takeaways
                </h3>
                <ul className="space-y-2">
                  {selectedEpisode.keyTakeaways.map((point, idx) => (
                    <li
                      key={idx}
                      className={`flex items-start gap-2.5 ${textStyles.takeaway} text-on-surface`}
                    >
                      <span className="material-symbols-outlined text-base text-primary mt-0.5 shrink-0">
                        check_circle
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-4">
              {selectedEpisode.sections.map((sec) => (
                <article
                  key={sec.id}
                  ref={(el) => {
                    sectionRefs.current[sec.id] = el;
                  }}
                  className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/25 space-y-3"
                >
                  <h3 className={`font-headline font-bold ${textStyles.sectionHeading} text-on-surface`}>
                    {sec.heading}
                  </h3>
                  <p className={`${textStyles.body} text-on-surface-variant`}>{sec.body}</p>
                  {sec.banglaNote && (
                    <div className="p-3.5 rounded-xl bg-surface-container border border-tertiary/25">
                      <p className={`${textStyles.bangla} font-bangla text-tertiary`}>
                        {sec.banglaNote}
                      </p>
                    </div>
                  )}
                  {sec.citation && (
                    <p className={`${textStyles.citation} font-mono text-outline`}>
                      {sec.citation}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>

          {/* Right Scholar Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  Lead Scholar
                </span>
                <span className="px-2 py-0.5 rounded bg-tertiary/15 text-tertiary text-[10px] font-bold">
                  {leadScholar.badge || 'FELLOW'}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <ScholarAvatar
                  name={leadScholar.name}
                  initials={leadScholar.initials}
                  image={leadScholar.image}
                  accentColor={leadScholar.accentColor}
                  size="lg"
                />
                <div className="min-w-0">
                  <h3 className="font-headline font-bold text-base text-on-surface">
                    {leadScholar.name}
                  </h3>
                  <p className="text-xs text-on-surface-variant">{leadScholar.institution}</p>
                </div>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">{leadScholar.bio}</p>
              <button
                type="button"
                onClick={() =>
                  navigate('scholars', { transition: 'push', scholarId: leadScholar.id })
                }
                className="w-full py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold hover:bg-surface-container-highest transition-colors"
              >
                View Full Profile
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/25 space-y-3">
              <h3 className="font-headline font-bold text-sm">Join Peer Annotation</h3>
              <p className="text-xs text-on-surface-variant">
                Discuss methodology, manuscript variants, and replication notes with Okkhor fellows.
              </p>
              <button
                type="button"
                onClick={() => navigate('create-thread', { transition: 'slide_up' })}
                className="w-full py-2.5 rounded-xl bg-primary/15 border border-primary/30 text-primary text-xs font-bold hover:bg-primary/25 transition-colors"
              >
                Open Discussion Thread
              </button>
            </div>

            {/* Offline Video & Manuscript Cache (IndexedDB) */}
            <div className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="material-symbols-outlined text-lg text-tertiary shrink-0">
                    offline_pin
                  </span>
                  <h3 className="font-headline font-bold text-sm truncate">Available Offline</h3>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isCachedOffline}
                  aria-label="Toggle Available Offline in sidebar"
                  disabled={!isOfflineStorageAvailable || isDownloadingOffline}
                  onClick={handleToggleOfflineCache}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
                    isCachedOffline ? 'bg-tertiary' : 'bg-outline-variant/60'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      isCachedOffline ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {isDownloadingOffline ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-primary font-semibold tabular-nums">
                    <span>Caching video stream &amp; captions...</span>
                    <span>{downloadPercent ?? 0}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                    <div
                      className="h-full bg-primary transition-[width] duration-150"
                      style={{ width: `${downloadPercent ?? 10}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {isCachedOffline && currentCachedRecord
                    ? `${currentCachedRecord.videoQuality ?? '1080p HD'} video bundle & manuscript stored locally (${formatCacheBytes(
                        currentCachedRecord.sizeBytes
                      )}) on ${new Date(currentCachedRecord.cachedAt).toLocaleDateString()}. Ready for offline viewing.`
                    : 'Toggle Available Offline to download this lecture video stream, captions, and manuscript locally to IndexedDB.'}
                </p>
              )}

              <div className="flex items-center gap-2">
                {isCachedOffline && (
                  <button
                    type="button"
                    onClick={() => openPlayer('video', selectedEpisode.id)}
                    className="flex-1 py-2.5 rounded-xl bg-tertiary/15 border border-tertiary/35 text-tertiary text-xs font-bold hover:bg-tertiary/25 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-base">play_circle</span>
                    <span>Watch Offline</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!isOfflineStorageAvailable || isDownloadingOffline}
                  onClick={handleToggleOfflineCache}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                    isCachedOffline
                      ? 'bg-surface-container-high border border-outline-variant/35 text-on-surface hover:bg-surface-container-highest'
                      : 'bg-tertiary/15 border border-tertiary/35 text-tertiary hover:bg-tertiary/25'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    {isCachedOffline ? 'delete_outline' : 'cloud_download'}
                  </span>
                  {isDownloadingOffline
                    ? 'Downloading...'
                    : isCachedOffline
                      ? 'Remove Copy'
                      : 'Download Video'}
                </button>
              </div>

              {cachedList.length > 0 && (
                <div className="pt-3 border-t border-outline-variant/20 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-outline">
                    <span className="font-semibold uppercase tracking-wider">Offline Downloads</span>
                    <span className="font-mono tabular-nums">
                      {cachedList.length} · {formatCacheBytes(totalCachedBytes)}
                    </span>
                  </div>
                  <ul className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                    {cachedList.map((item) => {
                      const active = item.id === selectedEpisode.id;
                      return (
                        <li
                          key={item.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors ${
                            active
                              ? 'bg-primary/15 text-primary font-semibold'
                              : 'bg-surface-container-low text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              navigate('episode-detail', {
                                transition: 'none',
                                episodeId: item.id,
                              })
                            }
                            className="text-left truncate flex-1"
                          >
                            {item.episode.title}
                          </button>
                          <span className="text-[10px] font-mono text-on-surface-variant shrink-0 tabular-nums">
                            {formatCacheBytes(item.sizeBytes)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeOfflineEpisode(item.id)}
                            aria-label={`Remove ${item.episode.title} from offline cache`}
                            className="p-0.5 rounded text-on-surface-variant hover:text-error shrink-0"
                          >
                            <span className="material-symbols-outlined text-sm">close</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* More Like This */}
        <section className="space-y-4 pb-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-headline font-extrabold text-xl">More Like This</h2>
              <p className="text-xs text-on-surface-variant">
                Related monographs in {selectedEpisode.discipline} &amp; {selectedEpisode.category}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollHorizons('left')}
                aria-label="Scroll related episodes left"
                className="w-8 h-8 rounded-lg bg-surface-container-high border border-outline-variant/30 flex items-center justify-center hover:bg-surface-container-highest"
              >
                <span className="material-symbols-outlined text-base">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => scrollHorizons('right')}
                aria-label="Scroll related episodes right"
                className="w-8 h-8 rounded-lg bg-surface-container-high border border-outline-variant/30 flex items-center justify-center hover:bg-surface-container-highest"
              >
                <span className="material-symbols-outlined text-base">chevron_right</span>
              </button>
            </div>
          </div>

          <div
            ref={horizonsRef}
            className="flex gap-5 overflow-x-auto scroll-smooth no-scrollbar pb-2"
          >
            {relatedSuggestions.map(({ episode: ep, matchReason }) => {
              const epReading = calculateArticleReadingStats(ep);
              return (
                <div
                  key={ep.id}
                  onClick={() =>
                    navigate('episode-detail', { transition: 'push', episodeId: ep.id })
                  }
                  className="min-w-[270px] max-w-[320px] flex-1 cursor-pointer rounded-xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all group flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] overflow-hidden relative">
                      <SmartImage
                        src={ep.image}
                        alt={ep.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {(() => {
                        const relBadge = getEpisodeStatusBadge(ep);
                        return relBadge ? (
                          <div className="absolute top-2.5 left-2.5 z-10">
                            <ThumbnailStatusBadge
                              status={relBadge.status}
                              releaseWindow={relBadge.releaseWindow}
                              compact
                            />
                          </div>
                        ) : null;
                      })()}
                      <ThumbnailProgressOverlay
                        episode={ep}
                        watchedSeconds={watchProgress[ep.id]}
                        statusPosition="bottom-left"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-primary block truncate">
                        {matchReason}
                      </span>
                      <h3 className="font-headline font-bold text-sm text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                        {ep.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant truncate">{ep.authors}</p>
                    </div>
                  </div>
                  <div className="px-4 pb-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                    <span>{epReading.label} · {ep.difficulty}</span>
                    <span>{ep.rating.toFixed(1)} ★</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};

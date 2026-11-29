import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { downloadBookmarksMarkdown, formatTimestamp } from '../../utils/fileExports';
import { formatCacheBytes } from '../../utils/offlineArticleDb';
import { getEpisodeWatchStats } from '../../utils/watchProgress';
import { SmartImage } from '../SmartImage';
import { ThumbnailProgressOverlay } from '../ThumbnailProgressOverlay';

type LibraryTab = 'saved' | 'offline' | 'watching' | 'notes';

export const SavedLibraryScreen: React.FC = () => {
  const {
    navigate,
    episodes,
    savedEpisodeIds,
    toggleSaveEpisode,
    cachedArticles,
    removeOfflineEpisode,
    cacheEpisodeForOffline,
    watchProgress,
    videoBookmarks,
    removeVideoBookmark,
    openPlayer,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<LibraryTab>('saved');
  const [searchQuery, setSearchQuery] = useState('');

  const episodeMap = useMemo(() => new Map(episodes.map((ep) => [ep.id, ep])), [episodes]);

  const savedEpisodes = useMemo(
    () => episodes.filter((ep) => savedEpisodeIds.includes(ep.id)),
    [episodes, savedEpisodeIds]
  );

  const offlineEpisodes = useMemo(
    () =>
      Object.values(cachedArticles)
        .sort((a, b) => b.cachedAt - a.cachedAt)
        .map((rec) => rec.episode),
    [cachedArticles]
  );

  const watchingEpisodes = useMemo(
    () =>
      episodes
        .filter((ep) => (watchProgress[ep.id] ?? 0) > 0)
        .sort((a, b) => (watchProgress[b.id] ?? 0) - (watchProgress[a.id] ?? 0)),
    [episodes, watchProgress]
  );

  const q = searchQuery.trim().toLowerCase();

  const filteredEpisodes = useMemo(() => {
    const source =
      activeTab === 'saved'
        ? savedEpisodes
        : activeTab === 'offline'
          ? offlineEpisodes
          : watchingEpisodes;
    if (!q) return source;
    return source.filter(
      (ep) =>
        ep.title.toLowerCase().includes(q) ||
        ep.authors.toLowerCase().includes(q) ||
        ep.discipline.toLowerCase().includes(q) ||
        ep.summary.toLowerCase().includes(q)
    );
  }, [activeTab, savedEpisodes, offlineEpisodes, watchingEpisodes, q]);

  const filteredBookmarks = useMemo(() => {
    if (!q) return videoBookmarks;
    return videoBookmarks.filter((bm) => {
      const ep = episodeMap.get(bm.episodeId);
      return (
        bm.note.toLowerCase().includes(q) ||
        bm.chapterTitle.toLowerCase().includes(q) ||
        (ep?.title.toLowerCase().includes(q) ?? false) ||
        (ep?.episodeCode.toLowerCase().includes(q) ?? false)
      );
    });
  }, [videoBookmarks, episodeMap, q]);

  const handleExportNotes = () => {
    if (videoBookmarks.length === 0) {
      showToast('No timestamped notes to export yet.', 'info');
      return;
    }
    downloadBookmarksMarkdown(videoBookmarks, episodes);
    showToast(`Downloaded ${videoBookmarks.length} timestamped notes as Markdown.`, 'success');
  };

  const tabs: { id: LibraryTab; label: string; icon: string; count: number }[] = [
    { id: 'saved', label: 'Saved Archive', icon: 'bookmarks', count: savedEpisodes.length },
    { id: 'offline', label: 'Offline Ready', icon: 'offline_pin', count: offlineEpisodes.length },
    {
      id: 'watching',
      label: 'Continue Watching',
      icon: 'play_circle',
      count: watchingEpisodes.length,
    },
    {
      id: 'notes',
      label: 'Timestamped Notes',
      icon: 'bookmark_added',
      count: videoBookmarks.length,
    },
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('home', { transition: 'push_back' })}
              className="flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              <span className="hidden sm:inline">Home</span>
            </button>
            <span className="text-outline-variant/50">/</span>
            <h1 className="font-headline font-extrabold text-base sm:text-lg text-on-surface">
              My Saved Library
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportNotes}
              className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-on-surface hover:border-primary transition-colors inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base text-primary">download</span>
              <span className="hidden sm:inline">Export Notes (.md)</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'push' })}
              className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity"
            >
              Browse Archive
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Hero Summary + Search */}
        <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/25 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
              Persisted Personal Vault
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface mt-0.5">
              Saved Monographs, Offline Cache &amp; Lecture Notes
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
              Everything here persists across reloads—jump right back into any saved lecture
              timestamp or offline IndexedDB article.
            </p>
          </div>

          <div className="relative w-full lg:w-80 shrink-0">
            <span className="material-symbols-outlined text-lg text-outline absolute left-3.5 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter saved studies or notes..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>
        </section>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  active
                    ? 'bg-primary text-on-primary border-primary shadow-md shadow-primary/15'
                    : 'bg-surface-container border-outline-variant/25 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-base">{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                    active ? 'bg-black/20 text-white' : 'bg-surface-container-high text-on-surface'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Timestamped Notes View */}
        {activeTab === 'notes' ? (
          <section className="space-y-3">
            {filteredBookmarks.length === 0 ? (
              <div className="p-10 rounded-2xl bg-surface-container border border-outline-variant/25 text-center space-y-3">
                <span className="material-symbols-outlined text-4xl text-primary/70">
                  bookmark_add
                </span>
                <h3 className="font-headline font-bold text-base text-on-surface">
                  No timestamped lecture notes yet
                </h3>
                <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                  Open any episode in Video mode and click the Bookmark icon (or press{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high font-mono">B</kbd>
                  ) to pin timestamped scholarly notes.
                </p>
                <button
                  type="button"
                  onClick={() => openPlayer('video', episodes[0].id)}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
                >
                  Launch Video Lecture
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredBookmarks.map((bm) => {
                  const ep = episodeMap.get(bm.episodeId);
                  return (
                    <article
                      key={bm.id}
                      className="p-5 rounded-2xl bg-surface-container border border-outline-variant/25 hover:border-primary/45 transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openPlayer('video', bm.episodeId, bm.timestampSeconds)
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/15 text-primary text-xs font-mono font-bold hover:bg-primary hover:text-on-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-sm">play_arrow</span>
                            <span>{formatTimestamp(bm.timestampSeconds)}</span>
                          </button>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-outline">{bm.createdAt}</span>
                            <button
                              type="button"
                              onClick={() => removeVideoBookmark(bm.id)}
                              aria-label="Delete timestamped note"
                              className="p-1 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                            >
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-tertiary">
                            {ep ? `${ep.episodeCode} • ${bm.chapterTitle}` : bm.chapterTitle}
                          </div>
                          {ep && (
                            <h3 className="font-headline font-bold text-sm text-on-surface mt-0.5">
                              {ep.title}
                            </h3>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed bg-surface-container-low p-3 rounded-xl border border-outline-variant/20">
                          {bm.note}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-outline-variant/15">
                        <button
                          type="button"
                          onClick={() =>
                            navigate('episode-detail', {
                              transition: 'push',
                              episodeId: bm.episodeId,
                            })
                          }
                          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Open Manuscript
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openPlayer('video', bm.episodeId, bm.timestampSeconds)
                          }
                          className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <span>Jump to Moment</span>
                          <span className="material-symbols-outlined text-sm">arrow_forward</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* Saved / Offline / Continue Watching Episode Grid */
          <section>
            {filteredEpisodes.length === 0 ? (
              <div className="p-10 rounded-2xl bg-surface-container border border-outline-variant/25 text-center space-y-3">
                <span className="material-symbols-outlined text-4xl text-primary/70">
                  {activeTab === 'offline' ? 'cloud_off' : 'bookmarks'}
                </span>
                <h3 className="font-headline font-bold text-base text-on-surface">
                  {activeTab === 'offline'
                    ? 'No offline articles cached yet'
                    : activeTab === 'watching'
                      ? 'No lectures in progress'
                      : 'No saved studies match your filter'}
                </h3>
                <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                  {activeTab === 'offline'
                    ? 'Open any article in the Master Archive and click "Save Offline" to store it locally in IndexedDB.'
                    : 'Explore the Master Archive Library to bookmark monographs or start watching 4K lectures.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('archive', { transition: 'push' })}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
                >
                  Open Master Archive
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredEpisodes.map((ep) => {
                  const saved = savedEpisodeIds.includes(ep.id);
                  const cachedRec = cachedArticles[ep.id];
                  const watchedSec = watchProgress[ep.id] ?? 0;
                  const watchStats = getEpisodeWatchStats(ep, watchedSec);
                  const pct = watchStats.percent;
                  const noteCount = videoBookmarks.filter((b) => b.episodeId === ep.id).length;

                  return (
                    <article
                      key={ep.id}
                      className="rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/45 transition-all flex flex-col"
                    >
                      <div
                        onClick={() =>
                          navigate('episode-detail', { transition: 'push', episodeId: ep.id })
                        }
                        className="aspect-[16/9] relative overflow-hidden cursor-pointer group"
                      >
                        <SmartImage
                          src={ep.image}
                          alt={ep.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold text-white uppercase tracking-wider">
                          {ep.episodeCode}
                        </span>
                        {cachedRec && (
                          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-emerald-500/90 text-black text-[10px] font-bold inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">offline_pin</span>
                            {formatCacheBytes(cachedRec.sizeBytes)}
                          </span>
                        )}
                        <ThumbnailProgressOverlay
                          episode={ep}
                          watchedSeconds={watchedSec}
                          statusPosition="bottom-left"
                        />
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-primary">
                            <span>{ep.discipline}</span>
                            {noteCount > 0 && (
                              <span className="text-tertiary">
                                {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                              </span>
                            )}
                          </div>
                          <h3
                            onClick={() =>
                              navigate('episode-detail', { transition: 'push', episodeId: ep.id })
                            }
                            className="font-headline font-bold text-sm sm:text-base text-on-surface mt-1 cursor-pointer hover:text-primary transition-colors line-clamp-2"
                          >
                            {ep.title}
                          </h3>
                          <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">
                            {ep.summary}
                          </p>
                        </div>

                        {watchStats.hasProgress && (
                          <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                            <span
                              className={
                                watchStats.isCompleted
                                  ? 'text-emerald-500 font-semibold'
                                  : undefined
                              }
                            >
                              {watchStats.isCompleted ? 'Completed (100%)' : `Watched ${pct}%`}
                            </span>
                            <span className="font-mono text-primary">
                              {watchStats.isCompleted
                                ? 'Rewatch'
                                : `Resume at ${formatTimestamp(watchedSec)}`}
                            </span>
                          </div>
                        )}

                        <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openPlayer('video', ep.id, watchedSec || undefined)}
                              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold inline-flex items-center gap-1 hover:opacity-95"
                            >
                              <span className="material-symbols-outlined text-sm">play_arrow</span>
                              <span>{watchedSec > 0 ? 'Resume' : 'Watch'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate('episode-detail', { transition: 'push', episodeId: ep.id })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary"
                            >
                              Read
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                cachedRec
                                  ? removeOfflineEpisode(ep.id)
                                  : cacheEpisodeForOffline(ep)
                              }
                              title={cachedRec ? 'Remove offline copy' : 'Cache for offline reading'}
                              className={`p-1.5 rounded-lg transition-colors ${
                                cachedRec
                                  ? 'text-emerald-400 hover:bg-emerald-500/15'
                                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                              }`}
                            >
                              <span className="material-symbols-outlined text-lg">
                                {cachedRec ? 'offline_pin' : 'download_for_offline'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSaveEpisode(ep.id)}
                              title={saved ? 'Remove from Saved Library' : 'Save to Library'}
                              className={`p-1.5 rounded-lg transition-colors ${
                                saved
                                  ? 'text-tertiary hover:bg-tertiary/15'
                                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                              }`}
                            >
                              <span
                                className={`material-symbols-outlined text-lg ${
                                  saved ? 'material-symbols-filled' : ''
                                }`}
                              >
                                bookmark
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

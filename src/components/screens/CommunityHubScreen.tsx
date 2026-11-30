import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ScholarAvatar } from '../ScholarAvatar';

const KNOWLEDGE_DOMAINS = [
  'All',
  'Linguistics',
  'History',
  'Philosophy',
  'Paleography',
  'Quantum',
  'বাংলা সাহিত্য',
];

export const CommunityHubScreen: React.FC = () => {
  const {
    navigate,
    threads,
    likedThreadIds,
    toggleLikeThread,
    addReply,
    incrementShareThread,
    user,
    unreadCount,
    selectedThreadId,
    setSelectedThreadId,
  } = useApp();

  const [tab, setTab] = useState<'Recent' | 'Trending' | 'Following'>('Recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [expandedReplyBox, setExpandedReplyBox] = useState<Record<string, boolean>>({});
  const [highlightedThreadId, setHighlightedThreadId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedThreadId) return;
    setTab('Recent');
    setSelectedDomain('All');
    setSearchQuery('');
    setExpandedReplyBox((prev) => ({ ...prev, [selectedThreadId]: true }));
    setHighlightedThreadId(selectedThreadId);

    const scrollTimer = window.setTimeout(() => {
      const targetEl = document.getElementById(`thread-${selectedThreadId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);

    const clearTimer = window.setTimeout(() => {
      setHighlightedThreadId((curr) => (curr === selectedThreadId ? null : curr));
      setSelectedThreadId(null);
    }, 4500);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [selectedThreadId, setSelectedThreadId]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = threads.filter((t) => {
      const domainOk =
        selectedDomain === 'All' ||
        t.category.toLowerCase() === selectedDomain.toLowerCase() ||
        t.tags.some((tag) => tag.toLowerCase().includes(selectedDomain.toLowerCase()));
      const queryOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q) ||
        t.author.toLowerCase().includes(q);
      const tabOk = tab !== 'Following' || likedThreadIds.includes(t.id) || t.replies.length > 0;
      return domainOk && queryOk && tabOk;
    });

    if (tab === 'Trending') {
      return [...list].sort((a, b) => b.likes - a.likes);
    }
    return list;
  }, [threads, searchQuery, selectedDomain, tab, likedThreadIds]);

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
            <a
              href="#the-archive"
              onClick={(e) => {
                e.preventDefault();
                navigate('archive', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              The Archive
            </a>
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
            <button
              type="button"
              onClick={() => navigate('explore', { transition: 'none' })}
              className="hover:text-on-surface transition-colors"
            >
              Curricula
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('create-thread', { transition: 'slide_up' })}
            className="px-4 py-2 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow hover:opacity-95 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">edit_square</span>
            Start Research
          </button>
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
            onClick={() => navigate('notifications', { transition: 'push' })}
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
            )}
          </button>
        </div>
      </header>

      {/* Main 3-Column Hub */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 lg:px-8 py-6">
        {/* Left Navigation & Pulse */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/25 space-y-4">
            <div className="flex items-center gap-3">
              <ScholarAvatar name={user.name} initials={user.avatarInitials} size="md" />
              <div className="min-w-0">
                <p className="font-headline font-bold text-sm truncate">{user.name}</p>
                <p className="text-[11px] text-on-surface-variant truncate">{user.role}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('create-thread', { transition: 'slide_up' })}
              className="w-full py-2.5 rounded-xl bg-primary/15 border border-primary/30 text-primary text-xs font-bold hover:bg-primary/25 transition-colors"
            >
              Start a Thread
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-surface-container-low border border-outline-variant/25 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-tertiary">
              Archive Pulse
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Active Threads</span>
                <span className="font-bold text-on-surface">{threads.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Peer Citations Today</span>
                <span className="font-bold text-primary">148</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Bilingual Folios</span>
                <span className="font-bold text-tertiary">27</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Discussion Feed */}
        <main className="lg:col-span-6 space-y-5 min-w-0">
          {/* Search + Tabs */}
          <div className="space-y-3">
            <div className="relative">
              <span className="material-symbols-outlined text-lg text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search the scrolls..."
                className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-surface-container border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
              <div className="flex items-center gap-2">
                {(['Recent', 'Trending', 'Following'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      tab === t
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Threads */}
          <div className="space-y-4">
            {filteredThreads.map((thread) => {
              const isLiked = likedThreadIds.includes(thread.id);
              const showReplyBox = expandedReplyBox[thread.id];
              const isHighlighted = highlightedThreadId === thread.id;
              return (
                <article
                  key={thread.id}
                  id={`thread-${thread.id}`}
                  className={`p-5 sm:p-6 rounded-2xl bg-surface-container border space-y-4 transition-colors ${
                    isHighlighted
                      ? 'border-primary ring-2 ring-primary/30'
                      : 'border-outline-variant/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ScholarAvatar
                        name={thread.author}
                        initials={thread.authorInitials}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-headline font-bold text-sm text-on-surface font-bangla">
                            {thread.author}
                          </span>
                          {thread.authorBadge && (
                            <span className="px-2 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-bold">
                              {thread.authorBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-on-surface-variant">
                          {thread.authorRole} • {thread.timestamp}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded bg-surface-container-high text-[10px] font-bold uppercase tracking-widest text-tertiary shrink-0">
                      {thread.category}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h2
                      className={`font-headline font-bold text-lg text-on-surface ${
                        thread.isBangla ? 'font-bangla' : ''
                      }`}
                    >
                      {thread.title}
                    </h2>
                    <p
                      className={`text-sm text-on-surface-variant leading-relaxed ${
                        thread.isBangla ? 'font-bangla' : ''
                      }`}
                    >
                      {thread.body}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {thread.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedDomain(tag)}
                        className="px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline-variant/25 text-[11px] font-medium text-on-surface-variant hover:text-primary font-bangla"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-outline-variant/20 flex items-center gap-5 text-xs font-semibold text-on-surface-variant">
                    <button
                      type="button"
                      onClick={() => toggleLikeThread(thread.id)}
                      className={`flex items-center gap-1.5 transition-colors ${
                        isLiked ? 'text-tertiary' : 'hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-base">thumb_up</span>
                      {thread.likes}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedReplyBox((prev) => ({
                          ...prev,
                          [thread.id]: !prev[thread.id],
                        }))
                      }
                      className="flex items-center gap-1.5 hover:text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">chat_bubble</span>
                      {thread.replies.length} Replies
                    </button>
                    <button
                      type="button"
                      onClick={() => incrementShareThread(thread.id)}
                      className="flex items-center gap-1.5 hover:text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">share</span>
                      {thread.shares}
                    </button>
                  </div>

                  {/* Replies & Inline Composer */}
                  {(thread.replies.length > 0 || showReplyBox) && (
                    <div className="pt-2 space-y-3">
                      {thread.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-on-surface">{reply.author}</span>
                            <span className="text-outline">{reply.timestamp}</span>
                          </div>
                          <p className="text-xs text-on-surface-variant leading-relaxed">
                            {reply.content}
                          </p>
                        </div>
                      ))}

                      {showReplyBox && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const draft = replyDrafts[thread.id] || '';
                            if (!draft.trim()) return;
                            addReply(thread.id, draft);
                            setReplyDrafts((prev) => ({ ...prev, [thread.id]: '' }));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={replyDrafts[thread.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))
                            }
                            placeholder="Write a peer annotation..."
                            className="flex-1 px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/35 text-xs text-on-surface focus:outline-none focus:border-primary"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
                          >
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </main>

        {/* Right Domains & Pro Card */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/25 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Knowledge Domains
            </h2>
            <div className="flex flex-wrap gap-2">
              {KNOWLEDGE_DOMAINS.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold font-bangla transition-colors ${
                    selectedDomain === domain
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {domain}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-surface-container-high to-surface-container border border-tertiary/35 space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">
              Fellowship Access
            </span>
            <h3 className="font-headline font-bold text-base">
              Lead Live Colloquia on Okkhor
            </h3>
            <p className="text-xs text-on-surface-variant">
              Publish interactive manuscript notes and host peer discussions with verified scholars.
            </p>
            <button
              type="button"
              onClick={() => navigate('settings', { transition: 'push' })}
              className="w-full py-2.5 rounded-xl bg-tertiary text-on-tertiary text-xs font-bold hover:opacity-95"
            >
              Upgrade to Premium
            </button>
          </div>
        </aside>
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
        <button type="button" className="flex flex-col items-center gap-0.5 text-primary">
          <span className="material-symbols-outlined material-symbols-filled text-xl">group</span>
          <span className="text-[11px] font-bold">Community</span>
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

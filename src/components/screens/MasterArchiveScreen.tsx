import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ARCHIVE_DISCIPLINES,
  IMAGES,
  LLM_HIGHLIGHT_CARDS,
} from '../../data/mockArchiveData';
import { SmartImage } from '../SmartImage';

type SearchScope = 'all' | 'title' | 'author' | 'description';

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

export const MasterArchiveScreen: React.FC = () => {
  const { navigate, episodes, showToast, user, savedEpisodeIds } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  const [samplesExpanded, setSamplesExpanded] = useState(false);
  const [llmIndex, setLlmIndex] = useState(0);
  const recentSectionRef = useRef<HTMLDivElement>(null);

  const openEpisode = (episodeId: string) => {
    navigate('episode-detail', { transition: 'push', episodeId });
  };

  const isSearching = searchQuery.trim().length > 0;

  const filteredEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return episodes.filter((ep) => {
      const matchesFilter =
        selectedFilter === 'All' ||
        (selectedFilter === 'Free Samples' && ep.isFreeSample) ||
        (selectedFilter === 'Latest Episodes' && ep.isLatest) ||
        (selectedFilter === 'Saved' && savedEpisodeIds.includes(ep.id)) ||
        ep.discipline.toLowerCase() === selectedFilter.toLowerCase() ||
        ep.category.toLowerCase() === selectedFilter.toLowerCase();

      if (!q) return matchesFilter;

      const titleMatch = ep.title.toLowerCase().includes(q);
      const authorMatch = ep.authors.toLowerCase().includes(q);
      const descriptionMatch =
        ep.summary.toLowerCase().includes(q) ||
        (ep.subtitle?.toLowerCase().includes(q) ?? false);

      const matchesSearch =
        searchScope === 'title'
          ? titleMatch
          : searchScope === 'author'
            ? authorMatch
            : searchScope === 'description'
              ? descriptionMatch
              : titleMatch || authorMatch || descriptionMatch;

      return matchesFilter && matchesSearch;
    });
  }, [episodes, searchQuery, searchScope, selectedFilter, savedEpisodeIds]);

  const featuredSampleEpisodes = [
    episodes.find((e) => e.id === 'ep-crispr-mammalian') ?? episodes[2],
    episodes.find((e) => e.id === 'ep-object-detection') ?? episodes[6],
    episodes.find((e) => e.id === 'ep-quantum-supremacy') ?? episodes[7],
    episodes.find((e) => e.id === 'ep-climate-sensor-networks') ?? episodes[8],
  ];

  const hiddenSampleEpisodes = [
    episodes.find((e) => e.id === 'ep-post-quantum-crypto') ?? episodes[9],
    episodes.find((e) => e.id === 'ep-graphene-synthesis') ?? episodes[10],
  ];

  const latestResearchList = [
    episodes.find((e) => e.id === 'ep-neural-architecture') ?? episodes[11],
    episodes.find((e) => e.id === 'ep-6g-terahertz') ?? episodes[12],
    episodes.find((e) => e.id === 'ep-tinyml-edge') ?? episodes[13],
    episodes.find((e) => e.id === 'ep-tactile-robotics') ?? episodes[14],
  ];

  const energySpotlight = episodes.find((e) => e.id === 'ep-perovskite-solar') ?? episodes[15];
  const batterySpotlight =
    episodes.find((e) => e.id === 'ep-solid-state-batteries') ?? episodes[16];

  const visibleLlmCards = useMemo(() => {
    const ordered = [
      ...LLM_HIGHLIGHT_CARDS.slice(llmIndex),
      ...LLM_HIGHLIGHT_CARDS.slice(0, llmIndex),
    ];
    return ordered;
  }, [llmIndex]);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => navigate('landing', { transition: 'push_back' })}
            className="text-xl font-extrabold font-headline tracking-tight text-on-surface"
          >
            Okkhor
          </button>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-on-surface-variant">
            <button
              type="button"
              onClick={() => setSelectedFilter('All')}
              className="text-primary font-semibold"
            >
              Browse
            </button>
            <button
              type="button"
              onClick={() => navigate('explore', { transition: 'none' })}
              className="hover:text-on-surface transition-colors"
            >
              Methods
            </button>
            <button
              type="button"
              onClick={() => navigate('scholars', { transition: 'none' })}
              className="hover:text-on-surface transition-colors"
            >
              Scholars
            </button>
            <button
              type="button"
              onClick={() => navigate('community', { transition: 'none' })}
              className="hover:text-on-surface transition-colors"
            >
              About
            </button>
          </nav>
        </div>

        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <span className="material-symbols-outlined text-lg text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Quick search archive"
              placeholder="Search archive..."
              className="w-full pl-10 pr-9 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear archive search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface p-0.5 rounded"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('create-thread', { transition: 'slide_up' })}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-high border border-outline-variant/35 text-xs font-bold hover:bg-surface-container-highest transition-colors"
          >
            <span className="material-symbols-outlined text-sm text-tertiary">upload_file</span>
            Submit Paper
          </button>
          <button
            type="button"
            onClick={() => navigate('sign-in', { transition: 'push' })}
            className="px-4 py-2 rounded-lg bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow hover:opacity-95"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Sidebar Filters */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-low/50 p-5 space-y-6">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
              Archive Index
            </p>
            {[
              { label: 'All', icon: 'library_books' },
              { label: 'Free Samples', icon: 'auto_awesome' },
              { label: 'Latest Episodes', icon: 'schedule' },
              { label: 'Energy Science', icon: 'bolt' },
              { label: 'Telecommunication', icon: 'cell_tower' },
              { label: 'Data Science', icon: 'analytics' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setSelectedFilter(item.label)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  selectedFilter === item.label
                    ? 'bg-primary/15 text-primary border border-primary/25'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-base">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2">
              Disciplines
            </p>
            <div className="flex flex-wrap lg:flex-col gap-1.5">
              {ARCHIVE_DISCIPLINES.map((disc) => (
                <button
                  key={disc}
                  type="button"
                  onClick={() => setSelectedFilter(disc)}
                  className={`text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                    selectedFilter === disc
                      ? 'bg-tertiary/15 text-tertiary font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  {disc}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Archive Content */}
        <main className="flex-1 p-6 lg:p-8 space-y-8 min-w-0">
          {/* Top Real-Time Archive Search Bar */}
          <section
            aria-label="Archive article search"
            className="p-4 sm:p-5 rounded-2xl bg-surface-container border border-outline-variant/30 shadow-sm space-y-3"
          >
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-xl text-primary absolute left-4 pointer-events-none">
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search articles by title, author, or description"
                placeholder="Search articles by title, author, or description..."
                className="w-full pl-12 pr-28 py-3 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
              />
              <div className="absolute right-3 flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-surface-container-high text-[11px] font-mono font-semibold text-on-surface-variant">
                  {filteredEpisodes.length} {filteredEpisodes.length === 1 ? 'article' : 'articles'}
                </span>
                {isSearching && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search query"
                    className="p-1 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">close</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Search fields"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span className="text-[11px] font-semibold text-outline mr-1">Filter by:</span>
                {(
                  [
                    { id: 'all', label: 'Title, Author & Description' },
                    { id: 'title', label: 'Title' },
                    { id: 'author', label: 'Author' },
                    { id: 'description', label: 'Description' },
                  ] as const
                ).map((scope) => (
                  <button
                    key={scope.id}
                    type="button"
                    onClick={() => setSearchScope(scope.id)}
                    aria-pressed={searchScope === scope.id}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      searchScope === scope.id
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {scope.label}
                  </button>
                ))}
              </div>
              {selectedFilter !== 'All' && (
                <span className="text-[11px] text-tertiary font-semibold">
                  Active Index: {selectedFilter}
                </span>
              )}
            </div>
          </section>

          {/* Instant Live Search Results (shown directly below search bar while searching) */}
          {(isSearching || selectedFilter !== 'All') && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline font-bold text-lg">
                  {isSearching
                    ? `Search Results (${filteredEpisodes.length}) for "${searchQuery.trim()}"`
                    : `Filtered Results (${filteredEpisodes.length}) — ${selectedFilter}`}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFilter('All');
                    setSearchQuery('');
                    setSearchScope('all');
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Clear Filter
                </button>
              </div>
              {filteredEpisodes.length === 0 ? (
                <div className="p-8 rounded-xl bg-surface-container-low border border-outline-variant/25 text-center space-y-2">
                  <p className="text-sm font-semibold">No matching articles found.</p>
                  <p className="text-xs text-on-surface-variant">
                    Try another title, author name, or description keyword, or reset your active
                    filter.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredEpisodes.map((ep) => (
                    <article
                      key={ep.id}
                      onClick={() => openEpisode(ep.id)}
                      className="group cursor-pointer rounded-xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all"
                    >
                      <div className="aspect-[16/9] overflow-hidden relative">
                        <SmartImage
                          src={ep.image}
                          alt={ep.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold text-white">
                          {ep.discipline}
                        </span>
                      </div>
                      <div className="p-4 space-y-2">
                        <h3 className="font-headline font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
                          <HighlightedText text={ep.title} query={searchQuery} />
                        </h3>
                        <p className="text-xs text-on-surface-variant line-clamp-2">
                          <HighlightedText text={ep.summary} query={searchQuery} />
                        </p>
                        <div className="pt-2 flex items-center justify-between text-[11px] text-outline gap-2">
                          <span className="truncate">
                            <HighlightedText text={ep.authors} query={searchQuery} />
                          </span>
                          <span className="shrink-0">{ep.duration}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Hero Banner */}
          <section className="relative rounded-2xl overflow-hidden border border-outline-variant/30 bg-surface-container-low">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 p-7 sm:p-10 space-y-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-[11px] font-bold uppercase tracking-widest">
                  Master Archive Library
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold font-headline tracking-tight leading-tight">
                  Illuminated Scientific Papers & Curated Audio Monographs
                </h1>
                <p className="text-sm text-on-surface-variant max-w-xl leading-relaxed">
                  Dive into peer-verified breakdowns across genetics, quantum cryptography, edge AI,
                  and ancient manuscript philology.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('explore', { transition: 'push' })}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow-lg shadow-primary/20"
                  >
                    Start Exploring
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      recentSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="px-5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-xs font-bold hover:bg-surface-container-highest"
                  >
                    Recent Papers
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('create-thread', { transition: 'slide_up' })}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-tertiary hover:underline sm:hidden"
                  >
                    Submit Paper
                  </button>
                </div>
              </div>
              <div className="lg:col-span-5 h-56 lg:h-full relative min-h-[220px]">
                <SmartImage
                  src={IMAGES.heroWorkspace}
                  alt="Master Archive Research Desk"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-surface-container-low via-transparent to-transparent hidden lg:block" />
              </div>
            </div>
          </section>

          {/* Free Samples Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold font-headline">Free Samples</h2>
                <p className="text-xs text-on-surface-variant">
                  Open-access monographs verified by Okkhor Fellows
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSamplesExpanded((v) => !v)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                {samplesExpanded ? 'Collapse' : 'Browse All'}
                <span className="material-symbols-outlined text-base">
                  {samplesExpanded ? 'expand_less' : 'chevron_right'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {featuredSampleEpisodes.map((ep) => (
                <article
                  key={ep.id}
                  onClick={() => openEpisode(ep.id)}
                  className="group cursor-pointer rounded-xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all flex flex-col"
                >
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <SmartImage
                      src={ep.image}
                      alt={ep.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold uppercase tracking-wider text-white">
                      {ep.episodeCode}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                        {ep.discipline}
                      </span>
                      <h3 className="font-headline font-bold text-sm text-on-surface mt-1 group-hover:text-primary transition-colors">
                        {ep.title}
                      </h3>
                    </div>
                    <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between text-[11px] text-on-surface-variant">
                      <span>{ep.duration}</span>
                      <span>{ep.reads} reads</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {samplesExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 animate-okkhor-fade-in">
                {hiddenSampleEpisodes.map((ep) => (
                  <article
                    key={ep.id}
                    onClick={() => openEpisode(ep.id)}
                    className="group cursor-pointer rounded-xl bg-surface-container-low border border-outline-variant/30 p-4 flex items-center gap-4 hover:border-primary/50 transition-all"
                  >
                    <div className="w-24 h-20 rounded-lg overflow-hidden shrink-0">
                      <SmartImage src={ep.image} alt={ep.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">
                        {ep.discipline} • {ep.duration}
                      </span>
                      <h3 className="font-headline font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
                        {ep.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant line-clamp-1 mt-1">
                        {ep.summary}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Latest Episodes & Energy Science Spotlight */}
          <section ref={recentSectionRef} className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold font-headline">Latest Episodes</h2>
                <span className="text-xs text-on-surface-variant">
                  Signed in: <strong className="text-on-surface">{user.name}</strong>
                </span>
              </div>
              <div className="space-y-3">
                {latestResearchList.map((ep) => (
                  <article
                    key={ep.id}
                    onClick={() => openEpisode(ep.id)}
                    className="group cursor-pointer p-4 rounded-xl bg-surface-container border border-outline-variant/25 hover:border-primary/45 transition-all flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0">
                        <SmartImage
                          src={ep.image}
                          alt={ep.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                          {ep.episodeCode} • {ep.discipline}
                        </span>
                        <h3 className="font-headline font-bold text-sm text-on-surface truncate group-hover:text-primary transition-colors">
                          {ep.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant truncate">{ep.authors}</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-on-surface-variant shrink-0">
                      {ep.duration}
                    </span>
                  </article>
                ))}
              </div>
            </div>

            <div className="xl:col-span-5 space-y-4">
              <h2 className="text-xl font-extrabold font-headline">Energy Science Spotlight</h2>
              <div className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-4">
                <span className="inline-block px-2.5 py-0.5 rounded bg-tertiary/15 text-tertiary text-[10px] font-bold uppercase tracking-widest">
                  Featured Monograph
                </span>
                <h3 className="font-headline font-bold text-lg text-on-surface">
                  {energySpotlight.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {energySpotlight.summary}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openEpisode(energySpotlight.id)}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95"
                  >
                    Read Full Episode
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showToast('Downloading Perovskite Tandem Monograph PDF...', 'success')
                    }
                    className="px-4 py-2 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold hover:bg-surface-container-highest"
                  >
                    Download PDF
                  </button>
                </div>
                <div
                  onClick={() => openEpisode(batterySpotlight.id)}
                  className="pt-4 border-t border-outline-variant/20 cursor-pointer group flex items-center justify-between"
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-outline">
                      Companion Study
                    </p>
                    <p className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
                      {batterySpotlight.title}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-base text-primary">
                    arrow_forward
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* LLMs Carousel */}
          <section className="space-y-4 pb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold font-headline">
                  Large Language Models & Reasoning
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Frontier architectures, alignment, and inference efficiency
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous LLM card"
                  onClick={() =>
                    setLlmIndex(
                      (i) => (i - 1 + LLM_HIGHLIGHT_CARDS.length) % LLM_HIGHLIGHT_CARDS.length
                    )
                  }
                  className="w-8 h-8 rounded-lg bg-surface-container-high border border-outline-variant/30 flex items-center justify-center hover:bg-surface-container-highest"
                >
                  <span className="material-symbols-outlined text-base">chevron_left</span>
                </button>
                <button
                  type="button"
                  aria-label="Next LLM card"
                  onClick={() => setLlmIndex((i) => (i + 1) % LLM_HIGHLIGHT_CARDS.length)}
                  className="w-8 h-8 rounded-lg bg-surface-container-high border border-outline-variant/30 flex items-center justify-center hover:bg-surface-container-highest"
                >
                  <span className="material-symbols-outlined text-base">chevron_right</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {visibleLlmCards.map((card) => (
                <article
                  key={card.title}
                  onClick={() => openEpisode(card.id)}
                  className="cursor-pointer p-5 rounded-xl bg-surface-container border border-outline-variant/25 hover:border-primary/50 transition-all space-y-2.5"
                >
                  <span className="inline-block px-2 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-bold tracking-widest">
                    {card.badge}
                  </span>
                  <h3 className="font-headline font-bold text-sm text-on-surface">{card.title}</h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {card.description}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

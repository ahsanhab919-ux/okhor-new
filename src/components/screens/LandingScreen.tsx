import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/mockArchiveData';
import { SmartImage } from '../SmartImage';
import { ThumbnailProgressOverlay } from '../ThumbnailProgressOverlay';

export const LandingScreen: React.FC = () => {
  const { navigate, openPlayer, showToast, unreadCount, episodes, watchProgress } = useApp();
  const [strategistModalOpen, setStrategistModalOpen] = useState(false);
  const [strategistEmail, setStrategistEmail] = useState('');

  const handleOpenEpisode = (episodeId: string) => {
    navigate('episode-detail', { transition: 'push', episodeId });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface selection:bg-primary selection:text-on-primary">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-surface/85 border-b border-outline-variant/20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-2xl font-bold tracking-tighter text-on-surface font-headline"
            >
              Okkhor
            </button>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-on-surface-variant">
              <a
                href="#all-episode"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('archive', { transition: 'none' });
                }}
                className="hover:text-on-surface transition-colors"
              >
                All Episode
              </a>
              <a
                href="#scholers"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('scholars', { transition: 'none' });
                }}
                className="hover:text-on-surface transition-colors"
              >
                Scholers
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
              <a
                href="#scholar-os"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('analytics', { transition: 'push' });
                }}
                className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0"
              >
                Scholar OS
              </a>
              <button
                type="button"
                onClick={() => navigate('admin-panel', { transition: 'push' })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary/15 text-primary font-bold text-xs hover:bg-primary/25 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
                Admin Panel
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('notifications', { transition: 'push' })}
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors hidden sm:flex"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('sign-in', { transition: 'push' })}
              className="px-4 py-2 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('create-account', { transition: 'push' })}
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-lg shadow-primary/15 hover:opacity-95 transition-all"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 px-6 overflow-hidden editorial-grid">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-high border border-outline-variant/30 text-[11px] font-bold tracking-[0.2em] uppercase text-primary">
              <span className="w-2 h-2 rounded-full bg-tertiary" />
              The Illuminated Research Archive
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold font-headline tracking-tight leading-[1.06] text-on-surface">
              Where Scholarly Depth Meets{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-tertiary">
                Living Inquiry
              </span>
            </h1>
            <p className="text-base sm:text-lg text-on-surface-variant max-w-xl leading-relaxed">
              Explore peer-curated audio monographs, multispectral manuscript studies, and
              interactive scientific briefs crafted for modern researchers and lifelong learners.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('archive', { transition: 'push' })}
                className="px-7 py-3.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-bold text-sm shadow-xl shadow-primary/20 hover:opacity-95 transition-all flex items-center gap-2"
              >
                Explore Library
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('home', { transition: 'push' })}
                className="px-6 py-3.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-on-surface font-semibold text-sm hover:bg-surface-container-highest transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-lg text-primary">school</span>
                Learner Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate('analytics', { transition: 'push' })}
                className="px-5 py-3.5 rounded-xl bg-primary/15 border border-primary/30 text-primary font-bold text-sm hover:bg-primary/25 transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-lg">terminal</span>
                Scholar OS
              </button>
            </div>
            <div className="pt-4 flex flex-wrap items-center gap-8 border-t border-outline-variant/20">
              <div>
                <p className="text-2xl font-extrabold font-headline text-on-surface">1,420+</p>
                <p className="text-xs text-on-surface-variant">Archival Episodes</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold font-headline text-on-surface">180+</p>
                <p className="text-xs text-on-surface-variant">Verified Scholars</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold font-headline text-on-surface">EN • বাংলা</p>
                <p className="text-xs text-on-surface-variant">Bilingual Preservation</p>
              </div>
            </div>
          </div>

          {/* Hero Visual Card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden bg-surface-container-low border border-outline-variant/30 shadow-2xl">
              <div className="aspect-[16/11] relative">
                <SmartImage
                  src={IMAGES.heroWorkspace}
                  alt="Okkhor Illuminated Archive Studio"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#10141a] via-[#10141a]/45 to-transparent" />
                <button
                  type="button"
                  onClick={() => openPlayer('video', 'ep-quantum-revolution')}
                  aria-label="Play featured archive preview"
                  className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-primary/90 text-on-primary flex items-center justify-center shadow-2xl hover:scale-105 transition-transform"
                >
                  <span className="material-symbols-outlined text-3xl">play_arrow</span>
                </button>
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div className="text-white">
                    <span className="inline-block px-2.5 py-0.5 rounded bg-tertiary text-[#391800] text-[10px] font-bold uppercase tracking-widest mb-2">
                      Preview Episode 01
                    </span>
                    <h2 className="font-headline font-bold text-lg sm:text-xl leading-snug">
                      The Quantum Revolution & Illuminated Folios
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">
                      12 min narrated briefing • 4K Studio & Bangla Annotations
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Knowledge Pillars */}
      <section className="py-20 px-6 bg-surface-container-low border-y border-outline-variant/20">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
                Curated Tracks
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-headline tracking-tight mt-2">
                Featured Research Episodes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'push' })}
              className="text-sm font-semibold text-primary hover:underline flex items-center gap-1 self-start md:self-auto"
            >
              Browse Full Archive
              <span className="material-symbols-outlined text-base">chevron_right</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Required Quantum Revolution Card */}
            <div
              onClick={() => handleOpenEpisode('ep-quantum-revolution')}
              className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all shadow-lg flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden relative">
                <SmartImage
                  src={IMAGES.quantum}
                  alt="The Quantum Revolution"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 text-[10px] font-bold uppercase tracking-widest text-white">
                  EPISODE 01
                </span>
                <ThumbnailProgressOverlay
                  episode={episodes.find((ep) => ep.id === 'ep-quantum-revolution')}
                  watchedSeconds={watchProgress['ep-quantum-revolution']}
                  statusPosition="bottom-left"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    Physics • 12m
                  </span>
                  <h3 className="font-headline font-bold text-lg text-on-surface mt-1 group-hover:text-primary transition-colors">
                    The Quantum Revolution
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-2 line-clamp-2">
                    Surface-code qubits, Bell entanglement experiments, and fault-tolerant computation.
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Dr. Elena Rostova</span>
                  <span className="material-symbols-outlined text-base text-primary">
                    arrow_forward
                  </span>
                </div>
              </div>
            </div>

            {/* Future of AGI */}
            <div
              onClick={() => handleOpenEpisode('ep-future-of-agi')}
              className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all shadow-lg flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden relative">
                <SmartImage
                  src={IMAGES.neural}
                  alt="Future of AGI"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 text-[10px] font-bold uppercase tracking-widest text-white">
                  EPISODE 08
                </span>
                <ThumbnailProgressOverlay
                  episode={episodes.find((ep) => ep.id === 'ep-future-of-agi')}
                  watchedSeconds={watchProgress['ep-future-of-agi']}
                  statusPosition="bottom-left"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    LLMs • 18m
                  </span>
                  <h3 className="font-headline font-bold text-lg text-on-surface mt-1 group-hover:text-primary transition-colors">
                    Future of AGI
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-2 line-clamp-2">
                    Neuro-symbolic world models and verifiable reasoning chains at test time.
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Dr. Sarah Chen</span>
                  <span className="material-symbols-outlined text-base text-primary">
                    arrow_forward
                  </span>
                </div>
              </div>
            </div>

            {/* Neuroplasticity 101 */}
            <div
              onClick={() => handleOpenEpisode('ep-neuroplasticity-101')}
              className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all shadow-lg flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden relative">
                <SmartImage
                  src={IMAGES.vellum}
                  alt="Neuroplasticity 101"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 text-[10px] font-bold uppercase tracking-widest text-white">
                  EPISODE 12
                </span>
                <ThumbnailProgressOverlay
                  episode={episodes.find((ep) => ep.id === 'ep-neuroplasticity-101')}
                  watchedSeconds={watchProgress['ep-neuroplasticity-101']}
                  statusPosition="bottom-left"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    Neuroscience • 15m
                  </span>
                  <h3 className="font-headline font-bold text-lg text-on-surface mt-1 group-hover:text-primary transition-colors">
                    Neuroplasticity 101
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-2 line-clamp-2">
                    Synaptic remodeling, spaced retrieval, and adult cortical consolidation.
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Dr. Elena Rostova</span>
                  <span className="material-symbols-outlined text-base text-primary">
                    arrow_forward
                  </span>
                </div>
              </div>
            </div>

            {/* Synthetic Biology */}
            <div
              onClick={() => handleOpenEpisode('ep-synthetic-biology')}
              className="group cursor-pointer rounded-2xl bg-surface-container border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all shadow-lg flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden relative">
                <SmartImage
                  src={IMAGES.biotech}
                  alt="Synthetic Biology"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 text-[10px] font-bold uppercase tracking-widest text-white">
                  EPISODE 04
                </span>
                <ThumbnailProgressOverlay
                  episode={episodes.find((ep) => ep.id === 'ep-synthetic-biology')}
                  watchedSeconds={watchProgress['ep-synthetic-biology']}
                  statusPosition="bottom-left"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    Genetics • 20m
                  </span>
                  <h3 className="font-headline font-bold text-lg text-on-surface mt-1 group-hover:text-primary transition-colors">
                    Synthetic Biology
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-2 line-clamp-2">
                    Programmable metabolic circuits and cell-free biomanufacturing platforms.
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Marcus Thorne</span>
                  <span className="material-symbols-outlined text-base text-primary">
                    arrow_forward
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scholarly Ecosystem + Bilingual Preservation */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
              Academic Rigor & Heritage
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-headline tracking-tight">
              From Cryogenic Quantum Labs to Medieval Bengali Vellum
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Okkhor bridges frontier science and cultural philology inside one illuminated
              workspace. Read synchronized manuscripts, listen to lossless scholar narrations, and
              annotate citations directly alongside verified fellows.
            </p>
            <div className="p-5 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2">
              <p className="text-sm font-bangla text-on-surface font-medium">
                “জ্ঞান ও গবেষণার চিরন্তন ধারাকে আধুনিক ডিজিটাল আর্কাইভে সংরক্ষণ করাই অক্ষরের মূল লক্ষ্য।”
              </p>
              <p className="text-xs text-on-surface-variant">
                — Okkhor Editorial Board, Dhaka & Zürich
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('scholars', { transition: 'push' })}
                className="px-5 py-2.5 rounded-lg bg-surface-container-high border border-outline-variant/35 text-sm font-semibold hover:bg-surface-container-highest transition-colors"
              >
                Meet Our Scholars
              </button>
              <button
                type="button"
                onClick={() => navigate('create-account', { transition: 'push' })}
                className="px-5 py-2.5 rounded-lg bg-tertiary/15 border border-tertiary/30 text-tertiary text-sm font-semibold hover:bg-tertiary/25 transition-colors"
              >
                Join as Scholar
              </button>
              <button
                type="button"
                onClick={() => navigate('create-account', { transition: 'push' })}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Apply to Teach
              </button>
            </div>
          </div>

          {/* Pricing / Membership Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">
                  Learner Access
                </span>
                <h3 className="text-2xl font-extrabold font-headline">Open Archive</h3>
                <p className="text-3xl font-extrabold font-headline text-primary">
                  $0 <span className="text-xs font-normal text-on-surface-variant">/ forever</span>
                </p>
                <ul className="space-y-2 text-xs text-on-surface-variant pt-2">
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-primary">check</span>
                    Free curated sample monographs
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-primary">check</span>
                    Synced Community Hub participation
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-primary">check</span>
                    Bilingual Bangla & English notes
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => navigate('create-account', { transition: 'push' })}
                className="w-full py-2.5 rounded-lg bg-surface-container-high border border-outline-variant/35 text-sm font-bold hover:bg-surface-container-highest transition-colors"
              >
                Start Your Archive
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-gradient-to-b from-surface-container-high to-surface-container border border-primary/40 shadow-xl flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-tertiary">
                  Scholar Pro
                </span>
                <h3 className="text-2xl font-extrabold font-headline">Research Fellow</h3>
                <p className="text-3xl font-extrabold font-headline text-on-surface">
                  $14 <span className="text-xs font-normal text-on-surface-variant">/ month</span>
                </p>
                <ul className="space-y-2 text-xs text-on-surface-variant pt-2">
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-tertiary">check</span>
                    Full 1,420+ episode dossier library
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-tertiary">check</span>
                    Offline PDF & lossless audio briefings
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-tertiary">check</span>
                    Direct peer threads with faculty leads
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => navigate('create-account', { transition: 'push' })}
                className="w-full py-2.5 rounded-lg bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-95 transition-opacity"
              >
                Start Your Journey
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="py-16 px-6 bg-surface-container-low border-t border-outline-variant/20">
        <div className="max-w-5xl mx-auto rounded-2xl p-8 sm:p-12 bg-surface-container border border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-headline">
              Institutional & University Partnerships
            </h2>
            <p className="text-sm text-on-surface-variant max-w-xl">
              Equip your department or laboratory with federated manuscript indexing and verified
              fellowship seats.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setStrategistModalOpen(true)}
              className="px-5 py-3 rounded-xl bg-surface-container-high border border-outline-variant/35 text-sm font-bold hover:bg-surface-container-highest transition-colors"
            >
              Talk to a Strategist
            </button>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'push' })}
              className="px-5 py-3 rounded-xl bg-primary text-on-primary text-sm font-bold hover:opacity-95 transition-opacity"
            >
              Browse Catalog
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t border-outline-variant/20 text-xs text-on-surface-variant">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-headline font-bold text-on-surface">
            Okkhor <span className="font-normal text-on-surface-variant">— The Illuminated Archive</span>
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              Master Library
            </button>
            <button
              type="button"
              onClick={() => navigate('scholars', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              Scholars
            </button>
            <button
              type="button"
              onClick={() => navigate('community', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              Community Hub
            </button>
            <button
              type="button"
              onClick={() => navigate('appearance-settings', { transition: 'push' })}
              className="hover:text-on-surface"
            >
              Appearance
            </button>
          </div>
        </div>
      </footer>

      {/* Strategist Inquiry Modal */}
      {strategistModalOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface-container border border-outline-variant/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-lg">Institutional Desk</h3>
              <button
                type="button"
                onClick={() => setStrategistModalOpen(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Share your institutional email and an Okkhor archival strategist will coordinate a
              departmental briefing.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStrategistModalOpen(false);
                setStrategistEmail('');
                showToast('Institutional briefing request logged.', 'success');
              }}
              className="space-y-3"
            >
              <input
                type="email"
                required
                value={strategistEmail}
                onChange={(e) => setStrategistEmail(e.target.value)}
                placeholder="chair@university.edu"
                className="w-full px-4 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-bold"
              >
                Request Briefing
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

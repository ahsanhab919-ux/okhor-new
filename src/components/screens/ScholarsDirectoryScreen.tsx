import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ScholarAvatar } from '../ScholarAvatar';

export const ScholarsDirectoryScreen: React.FC = () => {
  const {
    navigate,
    scholars,
    addScholar,
    selectedScholarId,
    setSelectedScholarId,
    episodes,
    user,
    unreadCount,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('All');
  const [institutionFilter, setInstitutionFilter] = useState('All');
  const [activePage, setActivePage] = useState(1);
  const [joinModalOpen, setJoinModalOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newInstitution, setNewInstitution] = useState('');
  const [newDiscipline, setNewDiscipline] = useState('Physics & Bio-Systems');

  const disciplines = useMemo(
    () => ['All', ...Array.from(new Set(scholars.map((s) => s.discipline)))],
    [scholars]
  );

  const institutions = useMemo(
    () => ['All', ...Array.from(new Set(scholars.map((s) => s.institution)))],
    [scholars]
  );

  const filteredScholars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scholars.filter((s) => {
      const discOk = disciplineFilter === 'All' || s.discipline === disciplineFilter;
      const instOk = institutionFilter === 'All' || s.institution === institutionFilter;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.institution.toLowerCase().includes(q) ||
        s.expertise.some((e) => e.toLowerCase().includes(q));
      return discOk && instOk && qOk;
    });
  }, [scholars, searchQuery, disciplineFilter, institutionFilter]);

  const featuredScholar =
    scholars.find((s) => s.id === selectedScholarId) ??
    scholars.find((s) => s.isFeatured) ??
    scholars[0];

  const handleViewResearch = (scholarId: string) => {
    const matchedEpisode = episodes.find((e) => e.scholarId === scholarId) ?? episodes[0];
    navigate('episode-detail', { transition: 'push', episodeId: matchedEpisode.id });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const initials = newName
      .trim()
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    addScholar({
      name: newName.trim(),
      role: newRole.trim() || 'Visiting Research Fellow',
      institution: newInstitution.trim() || 'Okkhor Independent Collective',
      discipline: newDiscipline,
      expertise: [newDiscipline, 'Peer Review'],
      bio: 'Newly inducted fellow contributing curated monographs and bilingual annotations to the Illuminated Archive.',
      publications: 12,
      citations: '1.4k',
      badge: 'NEW FELLOW',
      accentColor: '#adc6ff',
      initials: initials || 'NF',
    });
    setNewName('');
    setNewRole('');
    setNewInstitution('');
    setJoinModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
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
                navigate('archive', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              All Episodes
            </a>
            <span className="text-primary font-semibold">Scholars</span>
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
              placeholder="Search the directory..."
              className="w-full pl-10 pr-4 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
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
            onClick={() => navigate('explore', { transition: 'none' })}
            aria-label="Saved bookmarks"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high hidden sm:flex"
          >
            <span className="material-symbols-outlined">bookmark</span>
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
          <button
            type="button"
            onClick={() => navigate('profile', { transition: 'push' })}
            aria-label="Profile"
            className="ml-1"
          >
            <ScholarAvatar name={user.name} initials={user.avatarInitials} size="sm" />
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Left Navigation Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-low/50 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
              Directory Views
            </p>
            <button
              type="button"
              onClick={() => navigate('explore', { transition: 'none' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">collections_bookmark</span>
              Collections
            </button>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'none' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">science</span>
              Research
            </button>
            <button
              type="button"
              onClick={() => navigate('appearance-settings', { transition: 'push' })}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">settings</span>
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => showToast('Scholar Fellowship Desk contacted.', 'info')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-base">help</span>
              Support
            </button>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-surface-container-high to-surface-container border border-primary/30 space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">
              Institutional Tier
            </span>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Unlock direct peer review requests & private seminar recordings.
            </p>
            <button
              type="button"
              onClick={() => navigate('settings', { transition: 'push' })}
              className="w-full py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95"
            >
              Unlock Pro Access
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-8 space-y-8 min-w-0">
          {/* Header + Join Button */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
                Verified Faculty & Fellows
              </span>
              <h1 className="text-3xl font-extrabold font-headline tracking-tight mt-1">
                Scholars & Experts Directory
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setJoinModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow-lg shadow-primary/20 self-start sm:self-auto"
            >
              Join the Directory
            </button>
          </div>

          {/* Featured Scholar Spotlight */}
          <section className="p-6 sm:p-7 rounded-2xl bg-surface-container border border-outline-variant/30 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3 flex justify-center md:justify-start">
              <ScholarAvatar
                name={featuredScholar.name}
                initials={featuredScholar.initials}
                image={featuredScholar.image}
                accentColor={featuredScholar.accentColor}
                size="xl"
                className="w-28 h-28 text-2xl"
              />
            </div>
            <div className="md:col-span-9 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-tertiary/15 text-tertiary text-[10px] font-bold uppercase tracking-widest">
                  {featuredScholar.badge || 'FEATURED SCHOLAR'}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {featuredScholar.institution}
                </span>
              </div>
              <h2 className="font-headline font-extrabold text-2xl text-on-surface">
                {featuredScholar.name}
              </h2>
              <p className="text-xs font-semibold text-primary">{featuredScholar.role}</p>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {featuredScholar.bio}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap gap-2">
                  {featuredScholar.expertise.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg bg-surface-container-high text-[11px] font-medium text-on-surface-variant"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleViewResearch(featuredScholar.id)}
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow hover:opacity-95"
                >
                  View Research
                </button>
              </div>
            </div>
          </section>

          {/* Filter Toolbar */}
          <section className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by Discipline"
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-surface-container border border-outline-variant/30 text-xs font-semibold text-on-surface"
            >
              {disciplines.map((d) => (
                <option key={d} value={d}>
                  Discipline: {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by Institution"
              value={institutionFilter}
              onChange={(e) => setInstitutionFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-surface-container border border-outline-variant/30 text-xs font-semibold text-on-surface"
            >
              {institutions.map((inst) => (
                <option key={inst} value={inst}>
                  Institution: {inst}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => showToast(`Showing ${filteredScholars.length} verified scholars.`, 'info')}
              className="px-4 py-2 rounded-lg bg-primary/15 text-primary text-xs font-bold hover:bg-primary/25"
            >
              Apply
            </button>
            {(disciplineFilter !== 'All' || institutionFilter !== 'All' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setDisciplineFilter('All');
                  setInstitutionFilter('All');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-on-surface-variant hover:text-on-surface ml-auto"
              >
                Reset Filters
              </button>
            )}
          </section>

          {/* Directory Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredScholars.map((scholar) => (
              <div
                key={scholar.id}
                onClick={() => setSelectedScholarId(scholar.id)}
                className={`cursor-pointer p-5 rounded-2xl bg-surface-container border transition-all space-y-4 ${
                  selectedScholarId === scholar.id
                    ? 'border-primary/60 shadow-lg'
                    : 'border-outline-variant/25 hover:border-primary/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ScholarAvatar
                      name={scholar.name}
                      initials={scholar.initials}
                      image={scholar.image}
                      accentColor={scholar.accentColor}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h3 className="font-headline font-bold text-base text-on-surface truncate">
                        {scholar.name}
                      </h3>
                      <p className="text-xs text-on-surface-variant truncate">
                        {scholar.institution}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-surface-container-high text-[10px] font-bold text-primary shrink-0">
                    {scholar.publications} papers
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant line-clamp-2">{scholar.bio}</p>
                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20">
                  <span className="text-[11px] font-semibold text-outline">
                    {scholar.citations} citations
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewResearch(scholar.id);
                    }}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    View Research →
                  </button>
                </div>
              </div>
            ))}
          </section>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-2 pt-2">
            {[1, 2, 3, 42].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setActivePage(num);
                  showToast(`Viewing Scholars Directory page ${num}.`, 'info');
                }}
                className={`w-9 h-9 rounded-lg text-xs font-bold transition-colors ${
                  activePage === num
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container border border-outline-variant/30 text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </main>
      </div>

      {/* Join Directory Modal */}
      {joinModalOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface-container border border-outline-variant/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-lg">Join the Scholars Directory</h3>
              <button
                type="button"
                onClick={() => setJoinModalOpen(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleJoinSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name & Title (e.g. Dr. Nadia Rahman)"
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface"
              />
              <input
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="Research Role"
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface"
              />
              <input
                type="text"
                value={newInstitution}
                onChange={(e) => setNewInstitution(e.target.value)}
                placeholder="Institution / Lab"
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface"
              />
              <select
                value={newDiscipline}
                onChange={(e) => setNewDiscipline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface"
              >
                <option value="Physics & Bio-Systems">Physics & Bio-Systems</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Artificial Intelligence">Artificial Intelligence</option>
                <option value="Linguistics & History">Linguistics & History</option>
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-bold"
              >
                Submit Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

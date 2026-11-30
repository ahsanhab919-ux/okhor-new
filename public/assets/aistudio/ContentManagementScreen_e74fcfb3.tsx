import { useMemo, useState } from 'react';
import { ContentItem, ScreenId, TransitionType } from '../types';
import { AdminShell } from '../components/layout/AdminShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface ContentManagementScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  items: ContentItem[];
  onUpdateStatus: (id: string, status: ContentItem['status']) => void;
  onDeleteItem: (id: string) => void;
}

const STATUS_TABS: ContentItem['status'][] = ['Published', 'Draft', 'Pending Review', 'Archived'];

export function ContentManagementScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  items,
  onUpdateStatus,
  onDeleteItem,
}: ContentManagementScreenProps) {
  const [activeTab, setActiveTab] = useState<'All' | ContentItem['status']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const stats = useMemo(() => {
    const total = 1280 + items.length;
    const inReview = 40 + items.filter((i) => i.status === 'Pending Review').length;
    const live = 889 + items.filter((i) => i.status === 'Published').length;
    return { total, inReview, live };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const matchesTab = activeTab === 'All' || item.status === activeTab;
      const matchesDifficulty =
        difficultyFilter === 'All' || item.difficulty === difficultyFilter;
      const matchesSubject = subjectFilter === 'All' || item.category === subjectFilter;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesTab && matchesDifficulty && matchesSubject && matchesSearch;
    });
  }, [items, activeTab, difficultyFilter, subjectFilter, searchQuery]);

  return (
    <AdminShell
      activeScreen="content"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="school"
      topBarTitle="Dashboard"
      topBarTabs={[
        { label: 'Dashboard', target: 'dashboard', active: false },
        { label: 'Analytics', target: 'analytics', active: false },
      ]}
      adminName="Editorial Lead"
      adminRole="Content Ops"
    >
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Content Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-6">
          <div>
            <h2 className="text-4xl font-extrabold font-headline text-white tracking-tight">
              Content Library
            </h2>
            <p className="text-[#c2c6d6] mt-2 max-w-md text-sm">
              Manage and curate educational resources across all disciplines and difficulty levels.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('creator-studio', 'slide_up')}
            className="technical-gradient text-[#00285d] px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-xl shadow-[#4d8eff]/20 hover:brightness-105 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined">add</span>
            <span>Create New Content</span>
          </button>
        </div>

        {/* Dashboard Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-[#1c2026] rounded-xl p-5 flex flex-col justify-between h-32 border border-[#424754]/20">
            <span className="text-[#c2c6d6] text-xs font-bold uppercase tracking-widest">Total Assets</span>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-black text-white font-headline tabular-nums">
                {stats.total.toLocaleString()}
              </span>
              <span className="text-[#adc6ff] text-xs font-bold tabular-nums">+12%</span>
            </div>
          </div>

          <div className="bg-[#1c2026] rounded-xl p-5 flex flex-col justify-between h-32 border border-[#424754]/20">
            <span className="text-[#c2c6d6] text-xs font-bold uppercase tracking-widest">In Review</span>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-black text-white font-headline tabular-nums">
                {stats.inReview}
              </span>
              <span className="text-[#ffb786] text-xs font-bold">Needs Action</span>
            </div>
          </div>

          <div className="bg-[#1c2026] rounded-xl p-5 flex flex-col justify-between h-32 border border-[#424754]/20">
            <span className="text-[#c2c6d6] text-xs font-bold uppercase tracking-widest">Live Content</span>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-black text-white font-headline tabular-nums">
                {stats.live}
              </span>
              <span className="material-symbols-outlined text-emerald-400">check_circle</span>
            </div>
          </div>

          <div className="bg-[#1c2026] rounded-xl p-5 flex flex-col justify-between h-32 border border-[#424754]/20">
            <span className="text-[#c2c6d6] text-xs font-bold uppercase tracking-widest">Storage Used</span>
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold tabular-nums">
                <span className="text-white">72%</span>
                <span className="text-[#c2c6d6]">1.4 TB / 2.0 TB</span>
              </div>
              <div className="w-full bg-[#31353c] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#adc6ff] h-full w-[72%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters & Tabs Section */}
        <div className="bg-[#181c22] rounded-xl p-6 mb-8 space-y-5">
          <div className="flex flex-col xl:flex-row gap-4 items-start xl:items-center">
            <div className="flex flex-wrap bg-[#0a0e14] p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('All')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'All'
                    ? 'bg-[#1c2026] text-[#adc6ff] shadow-sm'
                    : 'text-[#c2c6d6] hover:text-white'
                }`}
              >
                All ({items.length})
              </button>
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    activeTab === tab
                      ? 'bg-[#1c2026] text-[#adc6ff] shadow-sm'
                      : 'text-[#c2c6d6] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex-1 w-full flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#c2c6d6] text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by title, author, or category..."
                  className="w-full bg-[#31353c] border-none rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#adc6ff]/30 text-[#dfe2eb] placeholder:text-[#8c909f] outline-none"
                />
              </div>
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                aria-label="Filter by difficulty"
                className="bg-[#31353c] border-none rounded-xl px-4 py-2.5 text-sm font-semibold text-[#dfe2eb] focus:ring-2 focus:ring-[#adc6ff]/30 outline-none"
              >
                <option value="All">Difficulty: All</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="General">General</option>
              </select>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="bg-[#31353c] border-none rounded-xl px-4 py-2.5 text-sm font-semibold text-[#dfe2eb] focus:ring-2 focus:ring-[#adc6ff]/30 outline-none"
              >
                <option value="All">Subject: All</option>
                <option value="Science">Science</option>
                <option value="Tech">Technology</option>
                <option value="Business">Business</option>
                <option value="Humanities">Humanities</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mr-2">
              Categories:
            </span>
            {(['All', 'Science', 'Tech', 'Business', 'Humanities'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSubjectFilter(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  subjectFilter === cat
                    ? 'bg-[#4d8eff] text-[#00285d]'
                    : 'bg-[#404a59]/40 text-[#bdc7d9] hover:bg-[#404a59]'
                }`}
              >
                {cat === 'All' ? 'All Subjects' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Content Table */}
        <div className="bg-[#1c2026] rounded-xl overflow-visible shadow-2xl shadow-black/40 border border-[#424754]/15">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#262a31] border-b border-[#424754]/20">
                  <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Asset Details
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Category
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Status
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Author
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Modified
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#424754]/15">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-[#c2c6d6]">
                      No content assets match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#262a31]/60 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-lg bg-[#31353c] overflow-hidden relative flex items-center justify-center shrink-0">
                            {item.thumbnail ? (
                              <>
                                <img
                                  src={item.thumbnail}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover opacity-80"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                  <span className="material-symbols-outlined text-white text-lg">
                                    {item.iconType}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <span
                                className={`material-symbols-outlined text-2xl ${
                                  item.iconType === 'description'
                                    ? 'text-[#ffb786]'
                                    : 'text-[#c2c6d6]'
                                }`}
                              >
                                {item.iconType}
                              </span>
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-white group-hover:text-[#adc6ff] transition-colors">
                              {item.title}
                            </h4>
                            <p className="text-xs text-[#c2c6d6] mt-0.5">{item.formatMeta}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-white">{item.category}</span>
                          <span className="text-[11px] text-[#c2c6d6] uppercase font-bold">
                            {item.difficulty}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            item.status === 'Published'
                              ? 'text-[#adc6ff]'
                              : item.status === 'Pending Review'
                                ? 'text-[#ffb786]'
                                : 'text-[#c2c6d6]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            {item.status === 'Published'
                              ? 'check_circle'
                              : item.status === 'Pending Review'
                                ? 'schedule'
                                : 'draft'}
                          </span>
                          {item.status}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <AvatarImage
                            src={item.authorAvatar}
                            alt={item.author}
                            initials={item.authorInitials}
                            className="w-6 h-6 rounded-full object-cover"
                            fallbackClassName="bg-[#31353c] text-[10px] font-bold text-white"
                          />
                          <span className="text-sm font-medium text-[#c2c6d6]">{item.author}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-[#c2c6d6] tabular-nums">
                        {item.modifiedDate}
                      </td>

                      <td className="px-6 py-4 text-right relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenuId((prev) => (prev === item.id ? null : item.id))}
                          className="p-2 rounded-lg text-[#c2c6d6] hover:text-white hover:bg-[#31353c] transition-colors"
                          aria-label={`Actions for ${item.title}`}
                        >
                          <span className="material-symbols-outlined">more_vert</span>
                        </button>

                        {openMenuId === item.id && (
                          <div className="absolute right-6 top-12 w-44 bg-[#181c22] border border-[#424754]/50 rounded-xl shadow-2xl py-1.5 z-30 text-left text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onNavigate('creator-studio', 'slide_up');
                              }}
                              className="w-full px-3.5 py-2 hover:bg-[#262a31] text-white font-medium flex items-center gap-2"
                            >
                              <span className="material-symbols-outlined text-sm">edit</span>
                              Open in Studio
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onUpdateStatus(item.id, 'Published');
                              }}
                              className="w-full px-3.5 py-2 hover:bg-[#262a31] text-[#adc6ff] font-medium flex items-center gap-2"
                            >
                              <span className="material-symbols-outlined text-sm">publish</span>
                              Publish Now
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onUpdateStatus(item.id, 'Archived');
                              }}
                              className="w-full px-3.5 py-2 hover:bg-[#262a31] text-[#c2c6d6] font-medium flex items-center gap-2"
                            >
                              <span className="material-symbols-outlined text-sm">archive</span>
                              Archive Asset
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onDeleteItem(item.id);
                              }}
                              className="w-full px-3.5 py-2 hover:bg-[#93000a]/30 text-[#ffb4ab] font-medium flex items-center gap-2"
                            >
                              <span className="material-symbols-outlined text-sm">delete</span>
                              Remove
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 bg-[#262a31] flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest tabular-nums">
              Showing {filteredItems.length} of {stats.total.toLocaleString()} results
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1c2026] hover:bg-[#353940] text-[#c2c6d6] transition-colors"
                aria-label="Previous page"
              >
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`w-9 h-9 flex items-center justify-center rounded-lg font-bold text-xs tabular-nums transition-colors ${
                    page === n
                      ? 'bg-[#adc6ff] text-[#00285d]'
                      : 'bg-[#1c2026] hover:bg-[#353940] text-[#c2c6d6]'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(3, p + 1))}
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1c2026] hover:bg-[#353940] text-[#c2c6d6] transition-colors"
                aria-label="Next page"
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

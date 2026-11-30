import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { GovernanceContentItem } from '../../types/adminRbac';
import { AdminPanelShell } from '../AdminPanelShell';
import { ScholarAvatar } from '../ScholarAvatar';

const STATUS_TABS: GovernanceContentItem['status'][] = [
  'Published',
  'Pending Review',
  'Draft',
  'Archived',
];

export const AdminContentManagementScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    governance,
    refreshGovernance,
    moderateGovernanceContent,
    deleteGovernanceContent,
  } = useAdminAuth();

  const [activeTab, setActiveTab] = useState<'All' | GovernanceContentItem['status']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  const items = governance?.contentItems ?? [];

  const stats = useMemo(() => {
    const total = 1280 + items.length;
    const inReview = items.filter((i) => i.status === 'Pending Review').length;
    const live = 889 + items.filter((i) => i.status === 'Published').length;
    return { total, inReview, live };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesTab = activeTab === 'All' || item.status === activeTab;
      const matchesDifficulty = difficultyFilter === 'All' || item.difficulty === difficultyFilter;
      const matchesSubject = subjectFilter === 'All' || item.category === subjectFilter;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesTab && matchesDifficulty && matchesSubject && matchesSearch;
    });
  }, [items, activeTab, difficultyFilter, subjectFilter, searchQuery]);

  const handleStatusChange = async (
    item: GovernanceContentItem,
    status: GovernanceContentItem['status']
  ) => {
    setBusyId(item.id);
    const res = await moderateGovernanceContent(item.id, status);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Could not update content status.', 'warning');
      return;
    }
    showToast(`Updated "${item.title}" to ${status}.`, 'success');
  };

  const handleRemove = async (item: GovernanceContentItem) => {
    setBusyId(item.id);
    const res = await deleteGovernanceContent(item.id);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Could not remove content asset.', 'warning');
      return;
    }
    showToast(`Removed "${item.title}" from platform catalog.`, 'info');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-content"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Content Governance"
      sidebarIcon="library_books"
      topSearchPlaceholder="Filter monographs, authors..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Platform Governance / Content Library
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Content Governance &amp; Moderation
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Approve, publish, archive, or moderate creator submissions across all Okkhor disciplines.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('admin-bulk-upload', { transition: 'none' })}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">cloud_upload</span>
            <span>Bulk Ingestion</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('creator-studio', { transition: 'push' })}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Open Creator Studio</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Total Catalog Assets</p>
          <div className="font-headline text-2xl font-extrabold text-on-surface tabular-nums mt-1">
            {stats.total.toLocaleString()}
          </div>
          <p className="text-xs text-primary font-semibold mt-1 tabular-nums">+12% this quarter</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Awaiting Review</p>
          <div className="font-headline text-2xl font-extrabold text-tertiary tabular-nums mt-1">
            {stats.inReview}
          </div>
          <p className="text-xs text-on-surface-variant mt-1">Editorial approval queue</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Published Live</p>
          <div className="font-headline text-2xl font-extrabold text-emerald-400 tabular-nums mt-1">
            {stats.live}
          </div>
          <p className="text-xs text-on-surface-variant mt-1">Indexed in Master Archive</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex justify-between items-center text-xs font-semibold text-on-surface-variant">
            <span>Vault Storage</span>
            <span className="font-mono text-on-surface tabular-nums">72%</span>
          </div>
          <div className="font-headline text-xl font-extrabold text-on-surface tabular-nums mt-1">
            1.4 TB / 2.0 TB
          </div>
          <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden mt-2.5">
            <div className="h-full bg-primary w-[72%]" />
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="p-4 rounded-2xl bg-surface-container border border-outline-variant/20 mb-6 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 bg-surface-container-lowest p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === 'All'
                ? 'bg-primary/15 text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All ({items.length})
          </button>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-primary/15 text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Filter by difficulty"
            className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface outline-none focus:border-primary"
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
            className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface outline-none focus:border-primary"
          >
            <option value="All">Subject: All</option>
            <option value="Science">Science</option>
            <option value="Tech">Tech</option>
            <option value="Business">Business</option>
            <option value="Humanities">Humanities</option>
          </select>
        </div>
      </div>

      {/* Content Governance Table */}
      <section className="rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/50 border-b border-outline-variant/15 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                <th className="px-5 py-3.5">Asset Details</th>
                <th className="px-5 py-3.5">Category · Level</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Author</th>
                <th className="px-5 py-3.5 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-on-surface-variant">
                    No content items match your current filter selection.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-container-high/40 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                          <span className="material-symbols-outlined text-xl">{item.iconType}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-on-surface truncate max-w-md">
                            {item.title}
                          </p>
                          <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                            {item.formatMeta} · {item.modifiedDate}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <span className="font-bold text-on-surface">{item.category}</span>
                      <span className="mx-1.5 text-outline">·</span>
                      <span className="text-on-surface-variant">{item.difficulty}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap ${
                          item.status === 'Published'
                            ? 'text-emerald-400'
                            : item.status === 'Pending Review'
                              ? 'text-tertiary'
                              : 'text-on-surface-variant'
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
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <ScholarAvatar name={item.author} initials={item.authorInitials} size="sm" />
                        <span className="text-xs font-semibold text-on-surface whitespace-nowrap">
                          {item.author}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {item.status !== 'Published' && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void handleStatusChange(item, 'Published')}
                            className="px-2.5 py-1.5 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 text-xs font-bold transition-colors whitespace-nowrap"
                          >
                            Publish
                          </button>
                        )}
                        {item.status !== 'Archived' && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void handleStatusChange(item, 'Archived')}
                            className="px-2.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/20 text-xs font-bold text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap"
                          >
                            Archive
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleRemove(item)}
                          aria-label={`Remove ${item.title}`}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminPanelShell>
  );
};

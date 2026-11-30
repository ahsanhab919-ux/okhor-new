import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { AdminPanelShell } from '../AdminPanelShell';
import { ScholarAvatar } from '../ScholarAvatar';

export const AdminScholarManagementScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    governance,
    refreshGovernance,
    approveGovernanceScholar,
  } = useAdminAuth();

  const [statusFilter, setStatusFilter] = useState<'All' | 'Verified' | 'Pending'>('All');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  const scholars = governance?.scholars ?? [];

  const disciplines = useMemo(
    () => ['All', ...Array.from(new Set(scholars.map((s) => s.discipline)))],
    [scholars]
  );

  const filteredScholars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scholars.filter((s) => {
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchesDiscipline = disciplineFilter === 'All' || s.discipline === disciplineFilter;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.discipline.toLowerCase().includes(q) ||
        s.institution.toLowerCase().includes(q);
      return matchesStatus && matchesDiscipline && matchesQuery;
    });
  }, [scholars, statusFilter, disciplineFilter, searchQuery]);

  const selectedScholar =
    scholars.find((s) => s.id === selectedId) ??
    scholars.find((s) => s.status === 'Pending') ??
    filteredScholars[0] ??
    scholars[0];

  const pendingQueueCount = scholars.filter((s) => s.status === 'Pending').length;

  const handleApprove = async (id: string, name: string) => {
    setBusyId(id);
    const res = await approveGovernanceScholar(id);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Could not approve scholar.', 'warning');
      return;
    }
    showToast(`Verified ${name} as an Okkhor Scholar.`, 'success');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-scholars"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Scholar Governance"
      sidebarIcon="school"
      topSearchPlaceholder="Search scholars or disciplines..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Platform Governance / Scholar Verification
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Scholar Management &amp; Verification
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Review academic credentials, verify creator-level scholars, and monitor contribution velocity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex bg-surface-container border border-outline-variant/20 p-1 rounded-xl">
            {(['All', 'Verified', 'Pending'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            value={disciplineFilter}
            onChange={(e) => setDisciplineFilter(e.target.value)}
            aria-label="Filter by discipline"
            className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface focus:outline-none focus:border-primary"
          >
            {disciplines.map((d) => (
              <option key={d} value={d}>
                {d === 'All' ? 'All Disciplines' : d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main 12-Column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Columns: Scholar Cards */}
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5 content-start">
          {filteredScholars.map((scholar) => {
            const isSelected = selectedScholar?.id === scholar.id;
            return (
              <article
                key={scholar.id}
                className={`p-5 rounded-2xl bg-surface-container border transition-all flex flex-col justify-between gap-5 ${
                  isSelected
                    ? 'border-primary/60'
                    : 'border-outline-variant/20 hover:border-outline-variant/45'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ScholarAvatar name={scholar.name} initials={scholar.initials} size="md" />
                      <div className="min-w-0">
                        <h2 className="font-headline font-bold text-base text-on-surface truncate">
                          {scholar.name}
                        </h2>
                        <p className="text-xs text-on-surface-variant truncate">
                          {scholar.discipline} · {scholar.institution}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                        scholar.status === 'Verified' ? 'text-tertiary' : 'text-primary'
                      }`}
                    >
                      {scholar.status === 'Verified' && (
                        <span className="material-symbols-outlined material-symbols-filled text-[14px]">
                          verified
                        </span>
                      )}
                      {scholar.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-surface-container-high/50 border border-outline-variant/15">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Contribution
                      </p>
                      <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                        <span className="font-headline text-xl font-extrabold text-on-surface">
                          {scholar.contribution.toLocaleString()}
                        </span>
                        <span className="text-[11px] font-bold text-primary">
                          {scholar.contributionDelta}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-container-high/50 border border-outline-variant/15">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Publications
                      </p>
                      <div className="font-headline text-xl font-extrabold text-on-surface mt-1 tabular-nums">
                        {String(scholar.publications).padStart(2, '0')}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(scholar.id)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      scholar.status === 'Pending'
                        ? 'bg-gradient-to-br from-primary-container to-primary text-on-primary-container shadow-md shadow-primary/15 hover:opacity-95'
                        : 'bg-surface-container-high border border-outline-variant/25 text-on-surface hover:border-primary'
                    }`}
                  >
                    {scholar.status === 'Pending' ? 'Review Credentials' : 'Inspect Dossier'}
                  </button>
                  {scholar.status === 'Verified' && (
                    <button
                      type="button"
                      onClick={() => navigate('admin-analytics', { transition: 'none' })}
                      className="px-3 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
                      title="Open platform analytics"
                    >
                      <span className="material-symbols-outlined text-base">monitoring</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {/* Onboard / Provision Staff Card */}
          <button
            type="button"
            onClick={() => navigate('permissions', { transition: 'none' })}
            className="p-6 rounded-2xl border-2 border-dashed border-outline-variant/35 hover:border-primary/60 bg-surface-container/40 transition-colors flex flex-col items-center justify-center text-center min-h-[210px] gap-2"
          >
            <div className="w-11 h-11 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-2xl">person_add</span>
            </div>
            <h3 className="font-headline font-bold text-sm text-on-surface">
              Provision Institutional Role
            </h3>
            <p className="text-xs text-on-surface-variant max-w-[210px]">
              Grant RBAC editorial or reviewer credentials in Access Management.
            </p>
          </button>
        </div>

        {/* Right 4 Columns: Profile Approval Panel & Network Health */}
        <aside className="xl:col-span-4 space-y-6">
          {selectedScholar && (
            <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline font-bold text-base text-on-surface">
                    Profile Approval
                  </h2>
                  <p className="text-xs font-semibold text-primary mt-0.5">
                    {selectedScholar.name} · {selectedScholar.institution}
                  </p>
                </div>
                <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                  Queue: {pendingQueueCount}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-surface-container-high/50 border border-outline-variant/15 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-lg">description</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-on-surface">Verification Dossier</p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      {selectedScholar.documents}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedScholar.status === 'Verified' || busyId === selectedScholar.id}
                  onClick={() => void handleApprove(selectedScholar.id, selectedScholar.name)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-primary/15 hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                >
                  <span className="material-symbols-outlined text-base">verified_user</span>
                  <span>
                    {selectedScholar.status === 'Verified'
                      ? 'Already Verified'
                      : busyId === selectedScholar.id
                        ? 'Verifying...'
                        : 'Approve Scholar'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      `Requested supplementary verification documents from ${selectedScholar.name}.`,
                      'info'
                    )
                  }
                  className="w-full py-2 rounded-xl text-xs font-bold text-error hover:bg-error/10 transition-colors"
                >
                  Request More Documentation
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Recent Profile Activity
                </h3>
                <div className="space-y-3">
                  {selectedScholar.recentChanges.map((chg) => (
                    <div
                      key={`${chg.title}-${chg.detail}`}
                      className="pb-3 border-b border-outline-variant/15 last:border-b-0 last:pb-0"
                    >
                      <p className="text-xs font-bold text-on-surface">{chg.title}</p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">{chg.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4">
            <h2 className="font-headline font-bold text-base text-on-surface">Network Health</h2>
            <div>
              <div className="flex justify-between text-xs font-semibold text-on-surface-variant mb-1.5">
                <span>Avg. Contribution Score</span>
                <span className="font-mono font-bold text-on-surface tabular-nums">1,420</span>
              </div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full w-[72%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-on-surface-variant mb-1.5">
                <span>Verification Velocity</span>
                <span className="font-mono font-bold text-on-surface tabular-nums">85%</span>
              </div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-tertiary rounded-full w-[85%]" />
              </div>
            </div>
          </section>
        </aside>
      </div>
    </AdminPanelShell>
  );
};

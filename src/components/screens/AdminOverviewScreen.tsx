import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { buildCsv, downloadFile } from '../../utils/fileExports';
import { AdminAuditLog } from '../AdminAuditLog';
import { AdminPanelShell } from '../AdminPanelShell';
import { ScholarAvatar } from '../ScholarAvatar';

const CHART_DATASETS: Record<
  '30d' | '90d' | 'ytd',
  { label: string; bars: { period: string; growth: number; consumption: number }[] }
> = {
  '30d': {
    label: 'Last 30 Days',
    bars: [
      { period: 'W1', growth: 40, consumption: 30 },
      { period: 'W2', growth: 55, consumption: 45 },
      { period: 'W3', growth: 75, consumption: 60 },
      { period: 'W4', growth: 90, consumption: 80 },
      { period: 'W5', growth: 65, consumption: 50 },
      { period: 'W6', growth: 85, consumption: 75 },
    ],
  },
  '90d': {
    label: 'Last 90 Days',
    bars: [
      { period: 'M1', growth: 48, consumption: 38 },
      { period: 'M2', growth: 62, consumption: 54 },
      { period: 'M3', growth: 78, consumption: 68 },
      { period: 'M4', growth: 94, consumption: 84 },
      { period: 'M5', growth: 72, consumption: 61 },
      { period: 'M6', growth: 88, consumption: 79 },
    ],
  },
  ytd: {
    label: 'Year to Date',
    bars: [
      { period: 'Q1', growth: 36, consumption: 28 },
      { period: 'Q2', growth: 52, consumption: 44 },
      { period: 'Q3', growth: 70, consumption: 59 },
      { period: 'Q4', growth: 95, consumption: 86 },
      { period: 'Q5', growth: 81, consumption: 73 },
      { period: 'Q6', growth: 92, consumption: 82 },
    ],
  },
};

export const AdminOverviewScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    rbac,
    governance,
    hasPermission,
    refreshRbac,
    resolveApproval,
    exportAdminAuditLogCsv,
  } = useAdminAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [timeframe, setTimeframe] = useState<'30d' | '90d' | 'ytd'>('30d');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (session && (!rbac || !governance)) {
      void refreshRbac();
    }
  }, [session, rbac, governance, refreshRbac]);

  const approvals = governance?.approvals ?? [];
  const scholars = governance?.scholars ?? [];
  const contentItems = governance?.contentItems ?? [];
  const auditLogs = rbac?.auditLogs ?? [];
  const tasks = rbac?.tasks ?? [];
  const language = governance?.systemConfig.language ?? 'en';

  const pendingApprovals = useMemo(
    () => approvals.filter((a) => a.status === 'pending'),
    [approvals]
  );

  const pendingScholars = useMemo(
    () => scholars.filter((s) => s.status === 'Pending'),
    [scholars]
  );

  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Completed'),
    [tasks]
  );

  const publishedContentCount = useMemo(
    () => contentItems.filter((c) => c.status === 'Published').length,
    [contentItems]
  );
  const inReviewContentCount = useMemo(
    () => contentItems.filter((c) => c.status === 'Pending Review').length,
    [contentItems]
  );

  const canResolveApprovals = hasPermission('tasks:delegate') || hasPermission('users:manage');

  const handleResolve = async (id: string, decision: 'approved' | 'rejected') => {
    setBusyId(id);
    const res = await resolveApproval(id, decision);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Could not resolve approval.', 'warning');
      return;
    }
    showToast(
      decision === 'approved' ? 'Platform request approved and audited.' : 'Platform request declined.',
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const handleExportReport = () => {
    const csv = buildCsv(
      ['Period', 'User Growth Index', 'Content Consumption Index'],
      CHART_DATASETS[timeframe].bars.map((b) => [b.period, b.growth, b.consumption])
    );
    downloadFile(`okkhor-platform-overview-${timeframe}.csv`, csv, 'text/csv;charset=utf-8');
    showToast(`Exported ${CHART_DATASETS[timeframe].label} governance report.`, 'success');
  };

  const cycleTimeframe = () => {
    setTimeframe((prev) => (prev === '30d' ? '90d' : prev === '90d' ? 'ytd' : '30d'));
  };

  const activeBars = CHART_DATASETS[timeframe].bars;

  return (
    <AdminPanelShell
      activeScreen="admin-panel"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Platform Governance"
      sidebarIcon="admin_panel_settings"
      topSearchPlaceholder="Search audit & governance..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Platform Governance / System Overview
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            {language === 'bn' ? 'সিস্টেম ওভারভিউ ও গভর্ন্যান্স' : 'System Overview & Governance'}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Govern platform learners, scholar verifications, content moderation, settlements, and RBAC task delegation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={cycleTimeframe}
            className="px-4 py-2.5 bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/25 rounded-xl text-xs font-bold text-on-surface flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">calendar_today</span>
            <span>{CHART_DATASETS[timeframe].label}</span>
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="px-4 py-2.5 bg-gradient-to-br from-primary-container to-primary text-on-primary-container rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-primary/15 hover:opacity-95 transition-all whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">download</span>
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 5-Column Platform KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-on-surface-variant">Total Users</span>
            <span className="text-xs font-bold text-emerald-400 tabular-nums">+12.5%</span>
          </div>
          <div className="font-headline text-2xl font-extrabold text-on-surface tabular-nums">
            1.2M+
          </div>
          <p className="text-[11px] text-on-surface-variant mt-1">Registered platform learners</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-on-surface-variant">Active Learners</span>
            <span className="text-xs font-bold text-emerald-400 tabular-nums">+8.2%</span>
          </div>
          <div className="font-headline text-2xl font-extrabold text-on-surface tabular-nums">
            458,290
          </div>
          <p className="text-[11px] text-on-surface-variant mt-1">30-day active readership</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-on-surface-variant">Total Content</span>
            <span className="text-xs font-bold text-primary tabular-nums">+1.4k</span>
          </div>
          <div className="font-headline text-2xl font-extrabold text-on-surface tabular-nums">
            {(24806 + contentItems.length).toLocaleString()}
          </div>
          <p className="text-[11px] text-on-surface-variant mt-1 tabular-nums">
            {inReviewContentCount} awaiting moderation
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-on-surface-variant">Monthly Revenue</span>
            <span className="text-xs font-bold text-emerald-400 tabular-nums">+18%</span>
          </div>
          <div className="font-headline text-2xl font-extrabold text-on-surface tabular-nums">
            $142.5K
          </div>
          <p className="text-[11px] text-on-surface-variant mt-1">Subscriptions &amp; grants</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-on-surface-variant">Open Tasks</span>
            <span className="text-xs font-bold text-tertiary tabular-nums">
              {pendingApprovals.length} approvals
            </span>
          </div>
          <div className="font-headline text-2xl font-extrabold text-primary tabular-nums">
            {openTasks.length}
          </div>
          <p className="text-[11px] text-on-surface-variant mt-1">Delegated across RBAC roles</p>
        </div>
      </div>

      {/* Main 12-Column Grid: Growth Chart + Side Governance Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        {/* Left 8 Columns: Growth vs Consumption + Pending Approvals */}
        <div className="xl:col-span-8 space-y-6">
          {/* Trend Chart */}
          <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Growth vs. Consumption Trend
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Platform learner acquisition against monograph engagement index ({CHART_DATASETS[timeframe].label})
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  User Growth
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                  Consumption
                </span>
              </div>
            </div>

            <div className="h-56 relative flex items-end justify-between gap-3 pt-4">
              {activeBars.map((bar, idx) => {
                const isPeak = idx === 3;
                const isHovered = hoveredBar === idx;
                return (
                  <div
                    key={bar.period}
                    onMouseEnter={() => setHoveredBar(idx)}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="flex flex-col flex-1 gap-2 h-full justify-end relative cursor-pointer"
                  >
                    {isHovered && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-surface-container-lowest border border-outline-variant/40 px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums text-on-surface whitespace-nowrap z-10 shadow-lg">
                        {bar.period}: {bar.growth}% · {bar.consumption}%
                      </div>
                    )}
                    <div className="flex items-end gap-1.5 h-full">
                      <div
                        className={`flex-1 rounded-t transition-colors ${
                          isPeak || isHovered ? 'bg-primary' : 'bg-primary/30 hover:bg-primary/50'
                        }`}
                        style={{ height: `${bar.growth}%` }}
                      />
                      <div
                        className={`flex-1 rounded-t transition-colors ${
                          isPeak || isHovered ? 'bg-tertiary' : 'bg-tertiary/30 hover:bg-tertiary/50'
                        }`}
                        style={{ height: `${bar.consumption}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-center text-on-surface-variant font-mono">
                      {bar.period}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pending Governance Approvals */}
          <section className="rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
            <div className="px-5 py-4 bg-surface-container-high/50 border-b border-outline-variant/15 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Pending Governance Approvals
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Platform-wide escalations requiring administrative sign-off
                </p>
              </div>
              <span className="text-xs font-bold text-tertiary tabular-nums">
                {pendingApprovals.length} pending
              </span>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-on-surface">All governance approvals resolved</p>
                <p className="text-xs text-on-surface-variant mt-1">
                  New scholar verifications, curriculum releases, and payout batches will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/15">
                {pendingApprovals.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-high/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface truncate">{item.title}</p>
                      <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                        {item.requester} · {item.category} ·{' '}
                        <span
                          className={
                            item.priority === 'critical'
                              ? 'text-error font-semibold'
                              : item.priority === 'normal'
                                ? 'text-primary font-semibold'
                                : 'text-on-surface-variant'
                          }
                        >
                          {item.priority}
                        </span>{' '}
                        · {item.submittedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!canResolveApprovals || busyId === item.id}
                        onClick={() => void handleResolve(item.id, 'approved')}
                        title={canResolveApprovals ? 'Approve request' : 'Requires delegation or user-manage role'}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 disabled:opacity-40 text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={!canResolveApprovals || busyId === item.id}
                        onClick={() => void handleResolve(item.id, 'rejected')}
                        title={canResolveApprovals ? 'Decline request' : 'Requires delegation or user-manage role'}
                        className="px-3 py-1.5 rounded-lg bg-error/15 text-error hover:bg-error/25 disabled:opacity-40 text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 Columns: Content Status + Scholar Verification Queue + Quick Actions */}
        <div className="xl:col-span-4 space-y-6">
          {/* Content Readiness Breakdown */}
          <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-headline font-bold text-base text-on-surface">Content Readiness</h2>
              <button
                type="button"
                onClick={() => navigate('admin-content', { transition: 'none' })}
                className="text-xs font-bold text-primary hover:underline"
              >
                Open Library
              </button>
            </div>
            <div className="flex items-center justify-center mb-5">
              <div
                className="w-36 h-36 rounded-full relative flex items-center justify-center"
                style={{
                  background: 'conic-gradient(var(--color-primary, #4d8eff) 0% 84%, var(--color-tertiary, #ffb786) 84% 100%)',
                }}
              >
                <div className="w-24 h-24 rounded-full bg-surface-container flex flex-col items-center justify-center">
                  <p className="text-2xl font-extrabold font-headline text-on-surface tabular-nums">
                    84%
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Published
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface-container-high/60 border border-outline-variant/15">
                <span className="text-on-surface-variant font-semibold">Live Catalog</span>
                <p className="font-headline text-lg font-extrabold text-on-surface tabular-nums mt-0.5">
                  {(12.4 + publishedContentCount * 0.01).toFixed(1)}k
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-high/60 border border-outline-variant/15">
                <span className="text-on-surface-variant font-semibold">In Review</span>
                <p className="font-headline text-lg font-extrabold text-tertiary tabular-nums mt-0.5">
                  {inReviewContentCount}
                </p>
              </div>
            </div>
          </section>

          {/* Scholar Verification Queue */}
          <section className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline font-bold text-base text-on-surface">
                Scholar Verification
              </h2>
              <span className="text-xs font-semibold text-tertiary tabular-nums">
                {pendingScholars.length} pending
              </span>
            </div>
            <div className="space-y-2.5">
              {scholars.slice(0, 3).map((scholar) => (
                <button
                  key={scholar.id}
                  type="button"
                  onClick={() => navigate('admin-scholars', { transition: 'none' })}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-surface-container-high transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ScholarAvatar name={scholar.name} initials={scholar.initials} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-on-surface truncate">{scholar.name}</p>
                      <p className="text-[11px] text-on-surface-variant truncate">
                        {scholar.discipline} · {scholar.status}
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-base text-on-surface-variant shrink-0">
                    chevron_right
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('admin-scholars', { transition: 'none' })}
              className="mt-3 w-full py-2 rounded-xl border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors"
            >
              Open Scholar Governance
            </button>
          </section>

          {/* Quick Governance Actions */}
          <section className="grid grid-cols-2 gap-3">
            {[
              { label: 'Manage Users', icon: 'group', target: 'admin-users' as const },
              { label: 'Broadcast', icon: 'campaign', target: 'admin-communications' as const },
              { label: 'Bulk Ingest', icon: 'cloud_upload', target: 'admin-bulk-upload' as const },
              { label: 'Delegate Task', icon: 'assignment_ind', target: 'tasks' as const },
            ].map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={() => navigate(act.target, { transition: 'none' })}
                className="p-4 rounded-2xl bg-surface-container border border-outline-variant/20 hover:border-primary/40 hover:bg-surface-container-high transition-all flex flex-col items-center justify-center gap-2 text-center"
              >
                <span className="material-symbols-outlined text-primary text-2xl">{act.icon}</span>
                <span className="text-xs font-bold text-on-surface whitespace-nowrap">{act.label}</span>
              </button>
            ))}
          </section>
        </div>
      </div>

      {/* Bottom Row: Dedicated Admin Audit Log Component */}
      <AdminAuditLog
        auditLogs={auditLogs}
        accounts={rbac?.accounts ?? []}
        externalSearchQuery={searchQuery}
        canExport={hasPermission('audit:export')}
        canViewFullRbac={hasPermission('users:manage')}
        onOpenPermissions={() => navigate('permissions', { transition: 'none' })}
        onRefresh={refreshRbac}
        onExportCsv={exportAdminAuditLogCsv}
        onNotify={showToast}
      />
    </AdminPanelShell>
  );
};

import React, { useMemo, useState } from 'react';
import type {
  AuditActionType,
  AuditLogCategory,
  AuditLogEntry,
  AuditLogSeverity,
} from '../data/scholarOsData';
import type {
  AuditLogExportParams,
  AuditLogExportResult,
} from '../context/AdminAuthContext';
import type { AdminAccountSummary } from '../types/adminRbac';
import { buildCsv, downloadFile } from '../utils/fileExports';

type TimeRangePreset = 'all' | '24h' | '7d' | '30d' | 'custom';

interface EnrichedAuditEntry extends AuditLogEntry {
  resolvedRole: string;
  resolvedCategory: AuditLogCategory;
  resolvedSeverity: AuditLogSeverity;
  resolvedActionType: AuditActionType;
  resolvedTimeMs: number;
  isElevatedRole: boolean;
}

export interface AdminAuditLogProps {
  auditLogs: AuditLogEntry[];
  accounts: AdminAccountSummary[];
  externalSearchQuery?: string;
  canExport: boolean;
  canViewFullRbac: boolean;
  onOpenPermissions: () => void;
  onRefresh: () => Promise<void>;
  onExportCsv: (params: AuditLogExportParams) => Promise<AuditLogExportResult>;
  onNotify: (message: string, tone?: 'info' | 'success' | 'warning') => void;
}

const ELEVATED_ROLES = new Set(['Super Admin', 'Admin', 'Finance Manager']);
const SEVERITY_TABS: ('All' | AuditLogSeverity)[] = ['All', 'Critical', 'Elevated', 'Standard'];
const ACTION_TYPE_OPTIONS: ('All' | AuditActionType)[] = [
  'All',
  'Create',
  'Update',
  'Delete',
  'Approve',
  'Security',
];
const CATEGORY_OPTIONS: ('All' | AuditLogCategory)[] = [
  'All',
  'Access & RBAC',
  'Governance',
  'Finance & PII',
  'Content',
  'Security',
];
const TIME_RANGE_OPTIONS: { id: TimeRangePreset; label: string }[] = [
  { id: 'all', label: 'All Time' },
  { id: '24h', label: 'Last 24 Hours' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'custom', label: 'Custom Date Range' },
];

function resolveRole(entry: AuditLogEntry, accounts: AdminAccountSummary[]): string {
  if (entry.actorRole) return entry.actorRole;
  const actorLower = entry.actor.trim().toLowerCase();
  const matched = accounts.find(
    (a) => a.email.toLowerCase() === actorLower || a.name.toLowerCase() === actorLower
  );
  if (matched) return matched.role;
  if (actorLower.includes('super admin')) return 'Super Admin';
  if (actorLower.includes('finance')) return 'Finance Manager';
  if (actorLower.includes('editor')) return 'Editor';
  if (actorLower.includes('reviewer')) return 'Reviewer';
  if (actorLower.includes('admin')) return 'Admin';
  return 'System';
}

function resolveCategory(entry: AuditLogEntry): AuditLogCategory {
  if (entry.category) return entry.category;
  const text = `${entry.title} ${entry.description} ${entry.highlight ?? ''}`.toLowerCase();
  if (
    text.includes('pii') ||
    text.includes('payout') ||
    text.includes('payment') ||
    text.includes('finance')
  ) {
    return 'Finance & PII';
  }
  if (
    text.includes('role') ||
    text.includes('permission') ||
    text.includes('rbac') ||
    text.includes('policy') ||
    text.includes('staff')
  ) {
    return 'Access & RBAC';
  }
  if (
    text.includes('denied') ||
    text.includes('blocked') ||
    text.includes('gateway') ||
    text.includes('credential') ||
    text.includes('ip ') ||
    text.includes('lock') ||
    text.includes('login') ||
    text.includes('settings')
  ) {
    return 'Security';
  }
  if (
    text.includes('content') ||
    text.includes('bulk') ||
    text.includes('ingest') ||
    text.includes('publish') ||
    text.includes('monograph')
  ) {
    return 'Content';
  }
  return 'Governance';
}

function resolveActionType(entry: AuditLogEntry): AuditActionType {
  if (entry.actionType) return entry.actionType;
  const text = `${entry.title} ${entry.description}`.toLowerCase();
  if (
    text.includes('delete') ||
    text.includes('removed') ||
    text.includes('revoked') ||
    text.includes('discard') ||
    text.includes('archived')
  ) {
    return 'Delete';
  }
  if (
    text.includes('denied') ||
    text.includes('blocked') ||
    text.includes('rotated') ||
    text.includes('pii') ||
    text.includes('unmask') ||
    text.includes('ip ') ||
    text.includes('lock') ||
    text.includes('login') ||
    text.includes('logout') ||
    text.includes('sign')
  ) {
    return 'Security';
  }
  if (
    text.includes('approved') ||
    text.includes('verified') ||
    text.includes('declined') ||
    text.includes('rejected')
  ) {
    return 'Approve';
  }
  if (
    text.includes('created') ||
    text.includes('added') ||
    text.includes('delegated') ||
    text.includes('dispatched') ||
    text.includes('broadcast') ||
    text.includes('ingested') ||
    text.includes('bootstrap')
  ) {
    return 'Create';
  }
  return 'Update';
}

function resolveSeverity(entry: AuditLogEntry, category: AuditLogCategory): AuditLogSeverity {
  if (entry.severity) return entry.severity;
  const text = `${entry.title} ${entry.description}`.toLowerCase();
  if (
    entry.tone === 'error' ||
    text.includes('revoked') ||
    text.includes('denied') ||
    text.includes('blocked') ||
    text.includes('rotated') ||
    text.includes('pii') ||
    text.includes('suspended') ||
    text.includes('deleted') ||
    text.includes('removed') ||
    text.includes('permission')
  ) {
    return 'Critical';
  }
  if (
    entry.tone === 'tertiary' ||
    category === 'Access & RBAC' ||
    category === 'Finance & PII' ||
    text.includes('approved') ||
    text.includes('delegated')
  ) {
    return 'Elevated';
  }
  return 'Standard';
}

function resolveTimestampMs(entry: AuditLogEntry): number {
  if (entry.createdAt) {
    const parsed = Date.parse(entry.createdAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const lower = entry.timestamp.toLowerCase();
  const now = Date.now();
  if (lower.includes('today')) return now - 2 * 60 * 60 * 1000;
  if (lower.includes('yesterday')) return now - 28 * 60 * 60 * 1000;
  const daysMatch = lower.match(/(\d+)\s+day/);
  if (daysMatch) {
    return now - Number(daysMatch[1]) * 24 * 60 * 60 * 1000;
  }
  const direct = Date.parse(entry.timestamp);
  return Number.isNaN(direct) ? now : direct;
}

function getSeverityMeta(severity: AuditLogSeverity): {
  icon: string;
  textClass: string;
  label: string;
} {
  if (severity === 'Critical') {
    return { icon: 'gpp_maybe', textClass: 'text-error', label: 'Critical' };
  }
  if (severity === 'Elevated') {
    return { icon: 'verified_user', textClass: 'text-tertiary', label: 'Elevated' };
  }
  return { icon: 'check_circle', textClass: 'text-primary', label: 'Standard' };
}

function getActionTypeClass(actionType: AuditActionType): string {
  switch (actionType) {
    case 'Delete':
      return 'text-error';
    case 'Security':
      return 'text-tertiary';
    case 'Approve':
      return 'text-emerald-400';
    case 'Create':
      return 'text-primary';
    default:
      return 'text-on-surface';
  }
}

export const AdminAuditLog: React.FC<AdminAuditLogProps> = ({
  auditLogs,
  accounts,
  externalSearchQuery = '',
  canExport,
  canViewFullRbac,
  onOpenPermissions,
  onRefresh,
  onExportCsv,
  onNotify,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | AuditLogSeverity>('All');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [actionTypeFilter, setActionTypeFilter] = useState<'All' | AuditActionType>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AuditLogCategory>('All');
  const [timeRange, setTimeRange] = useState<TimeRangePreset>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [elevatedOnly, setElevatedOnly] = useState(false);
  const [expandedList, setExpandedList] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportScope, setExportScope] = useState<'filtered' | 'all'>('filtered');
  const [exporting, setExporting] = useState(false);
  const [inspectedEntry, setInspectedEntry] = useState<EnrichedAuditEntry | null>(null);

  const enrichedLogs = useMemo<EnrichedAuditEntry[]>(() => {
    return auditLogs.map((entry) => {
      const resolvedRole = resolveRole(entry, accounts);
      const resolvedCategory = resolveCategory(entry);
      const resolvedSeverity = resolveSeverity(entry, resolvedCategory);
      const resolvedActionType = resolveActionType(entry);
      const resolvedTimeMs = resolveTimestampMs(entry);
      return {
        ...entry,
        resolvedRole,
        resolvedCategory,
        resolvedSeverity,
        resolvedActionType,
        resolvedTimeMs,
        isElevatedRole: ELEVATED_ROLES.has(resolvedRole),
      };
    });
  }, [auditLogs, accounts]);

  const roleOptions = useMemo(() => {
    const unique = new Set<string>([
      'Super Admin',
      'Admin',
      'Finance Manager',
      'Editor',
      'Reviewer',
      'System',
    ]);
    enrichedLogs.forEach((e) => unique.add(e.resolvedRole));
    return ['All', ...Array.from(unique)];
  }, [enrichedLogs]);

  const metrics = useMemo(() => {
    const total = enrichedLogs.length;
    const criticalCount = enrichedLogs.filter((e) => e.resolvedSeverity === 'Critical').length;
    const elevatedActionCount = enrichedLogs.filter((e) => e.isElevatedRole).length;
    const distinctElevatedActors = new Set(
      enrichedLogs.filter((e) => e.isElevatedRole).map((e) => e.actor)
    ).size;
    return { total, criticalCount, elevatedActionCount, distinctElevatedActors };
  }, [enrichedLogs]);

  const severityCounts = useMemo(
    () => ({
      All: enrichedLogs.length,
      Critical: enrichedLogs.filter((e) => e.resolvedSeverity === 'Critical').length,
      Elevated: enrichedLogs.filter((e) => e.resolvedSeverity === 'Elevated').length,
      Standard: enrichedLogs.filter((e) => e.resolvedSeverity === 'Standard').length,
    }),
    [enrichedLogs]
  );

  const combinedQuery = (localSearch.trim() || externalSearchQuery.trim()).toLowerCase();

  const filteredLogs = useMemo(() => {
    const now = Date.now();
    const windowMsMap: Record<Exclude<TimeRangePreset, 'all' | 'custom'>, number> = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    };

    const customStartMs = customStartDate ? Date.parse(`${customStartDate}T00:00:00`) : null;
    const customEndMs = customEndDate ? Date.parse(`${customEndDate}T23:59:59.999`) : null;

    return enrichedLogs.filter((entry) => {
      if (severityFilter !== 'All' && entry.resolvedSeverity !== severityFilter) return false;
      if (roleFilter !== 'All' && entry.resolvedRole !== roleFilter) return false;
      if (actionTypeFilter !== 'All' && entry.resolvedActionType !== actionTypeFilter) return false;
      if (categoryFilter !== 'All' && entry.resolvedCategory !== categoryFilter) return false;
      if (elevatedOnly && !entry.isElevatedRole) return false;

      // Timestamp range filtering
      if (timeRange === '24h' || timeRange === '7d' || timeRange === '30d') {
        if (now - entry.resolvedTimeMs > windowMsMap[timeRange]) return false;
      } else if (timeRange === 'custom') {
        if (customStartMs !== null && !Number.isNaN(customStartMs) && entry.resolvedTimeMs < customStartMs) {
          return false;
        }
        if (customEndMs !== null && !Number.isNaN(customEndMs) && entry.resolvedTimeMs > customEndMs) {
          return false;
        }
      }

      if (!combinedQuery) return true;
      return (
        entry.title.toLowerCase().includes(combinedQuery) ||
        entry.actor.toLowerCase().includes(combinedQuery) ||
        entry.resolvedRole.toLowerCase().includes(combinedQuery) ||
        entry.resolvedActionType.toLowerCase().includes(combinedQuery) ||
        entry.description.toLowerCase().includes(combinedQuery) ||
        (entry.highlight ?? '').toLowerCase().includes(combinedQuery) ||
        entry.resolvedCategory.toLowerCase().includes(combinedQuery) ||
        entry.timestamp.toLowerCase().includes(combinedQuery)
      );
    });
  }, [
    enrichedLogs,
    severityFilter,
    roleFilter,
    actionTypeFilter,
    categoryFilter,
    timeRange,
    customStartDate,
    customEndDate,
    elevatedOnly,
    combinedQuery,
  ]);

  const visibleLogs = expandedList ? filteredLogs : filteredLogs.slice(0, 8);

  const activeFilterCount =
    (severityFilter !== 'All' ? 1 : 0) +
    (roleFilter !== 'All' ? 1 : 0) +
    (actionTypeFilter !== 'All' ? 1 : 0) +
    (categoryFilter !== 'All' ? 1 : 0) +
    (timeRange !== 'all' ? 1 : 0) +
    (elevatedOnly ? 1 : 0) +
    (localSearch.trim() ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const handleResetFilters = () => {
    setLocalSearch('');
    setSeverityFilter('All');
    setRoleFilter('All');
    setActionTypeFilter('All');
    setCategoryFilter('All');
    setTimeRange('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setElevatedOnly(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
    onNotify('Synced latest server audit log stream.', 'info');
  };

  const handleOpenExportModal = () => {
    if (!canExport) {
      onNotify('Your role requires audit:export permission to download compliance logs.', 'warning');
      return;
    }
    setExportScope(hasActiveFilters ? 'filtered' : 'all');
    setExportModalOpen(true);
  };

  const handleConfirmExportCsv = async () => {
    if (!canExport) {
      onNotify('Your role requires audit:export permission to download compliance logs.', 'warning');
      return;
    }
    setExporting(true);
    const result = await onExportCsv({
      scope: exportScope,
      role: roleFilter,
      actionType: actionTypeFilter,
      severity: severityFilter,
      category: categoryFilter,
      timeRange,
      startDate: customStartDate,
      endDate: customEndDate,
      elevatedOnly,
      search: combinedQuery,
    });
    setExporting(false);

    if (!result.ok || typeof result.csv !== 'string') {
      onNotify(result.error || 'Could not generate audit log CSV archive.', 'warning');
      return;
    }

    const filename =
      result.filename ||
      `okkhor-admin-audit-log-${exportScope}-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadFile(filename, result.csv, 'text/csv;charset=utf-8;');
    setExportModalOpen(false);
    const count = result.exportedCount ?? (exportScope === 'all' ? enrichedLogs.length : filteredLogs.length);
    onNotify(
      `Downloaded ${count} audited governance record${count === 1 ? '' : 's'} to ${filename}.`,
      'success'
    );
  };

  const handleCopyEventId = async (eventId: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(eventId);
        onNotify(`Copied audit record ID ${eventId}.`, 'info');
      }
    } catch {
      onNotify(`Audit record ID: ${eventId}`, 'info');
    }
  };

  return (
    <section
      aria-label="Admin Audit Log"
      className="rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden"
    >
      {/* Header Row */}
      <div className="px-5 py-4 border-b border-outline-variant/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline font-bold text-base text-on-surface">
            Admin Audit Log &amp; Elevated Role Accountability
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Immutable server-verified trail of critical governance mutations, RBAC policy edits, PII overrides, and credential rotations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base">refresh</span>
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenExportModal}
            disabled={!canExport}
            title={canExport ? 'Configure and download audit log CSV archive' : 'Requires audit:export permission'}
            className="px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary disabled:opacity-40 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base text-primary">download</span>
            <span>Export CSV</span>
          </button>

          {canViewFullRbac && (
            <button
              type="button"
              onClick={onOpenPermissions}
              className="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-base">admin_panel_settings</span>
              <span>RBAC Policies</span>
            </button>
          )}
        </div>
      </div>

      {/* Accountability Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-outline-variant/15 border-b border-outline-variant/15 bg-surface-container-low/40">
        <div className="px-5 py-3">
          <p className="text-[11px] font-semibold text-on-surface-variant">Tracked Audit Events</p>
          <p className="font-headline text-lg font-extrabold text-on-surface tabular-nums mt-0.5">
            {metrics.total}
          </p>
        </div>
        <div className="px-5 py-3">
          <p className="text-[11px] font-semibold text-on-surface-variant">Critical Actions</p>
          <p className="font-headline text-lg font-extrabold text-error tabular-nums mt-0.5">
            {metrics.criticalCount}
          </p>
        </div>
        <div className="px-5 py-3">
          <p className="text-[11px] font-semibold text-on-surface-variant">Elevated-Role Actions</p>
          <p className="font-headline text-lg font-extrabold text-primary tabular-nums mt-0.5">
            {metrics.elevatedActionCount}
          </p>
        </div>
        <div className="px-5 py-3">
          <p className="text-[11px] font-semibold text-on-surface-variant">Active Elevated Actors</p>
          <p className="font-headline text-lg font-extrabold text-tertiary tabular-nums mt-0.5">
            {metrics.distinctElevatedActors}
          </p>
        </div>
      </div>

      {/* Multi-Dimensional Filter Controls */}
      <div className="px-5 py-3.5 border-b border-outline-variant/15 space-y-3">
        {/* Row 1: Severity Segmented Tabs + Elevated Roles Toggle + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/20"
              role="tablist"
              aria-label="Filter audit logs by severity"
            >
              {SEVERITY_TABS.map((sev) => {
                const active = severityFilter === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSeverityFilter(sev)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    <span>{sev}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? 'text-on-primary/85' : 'text-on-surface-variant/80'
                      }`}
                    >
                      {severityCounts[sev]}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setElevatedOnly((prev) => !prev)}
              aria-pressed={elevatedOnly}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                elevatedOnly
                  ? 'bg-primary/15 border-primary/50 text-primary'
                  : 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Elevated Roles Only
            </button>
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <span className="material-symbols-outlined text-base text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search actor, target, action..."
              aria-label="Search audit log entries"
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* Row 2: Role, Action Type, Timestamp Range, Domain & Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* User Role Filter */}
          <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span className="font-semibold whitespace-nowrap">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by user role"
              className="px-2.5 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
            >
              {roleOptions.map((role) => (
                <option key={role} value={role}>
                  {role === 'All' ? 'All Roles' : role}
                </option>
              ))}
            </select>
          </label>

          {/* Action Type Filter */}
          <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span className="font-semibold whitespace-nowrap">Action:</span>
            <select
              value={actionTypeFilter}
              onChange={(e) => setActionTypeFilter(e.target.value as 'All' | AuditActionType)}
              aria-label="Filter by action type"
              className="px-2.5 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
            >
              {ACTION_TYPE_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {act === 'All' ? 'All Actions' : act}
                </option>
              ))}
            </select>
          </label>

          {/* Timestamp Range Filter */}
          <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span className="font-semibold whitespace-nowrap">Time Range:</span>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as TimeRangePreset)}
              aria-label="Filter by timestamp range"
              className="px-2.5 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
            >
              {TIME_RANGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {/* Custom Date Range Pickers */}
          {timeRange === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                <span>From</span>
                <input
                  type="date"
                  value={customStartDate}
                  max={customEndDate || undefined}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  aria-label="Audit log start date"
                  className="px-2.5 py-1 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs font-mono text-on-surface focus:outline-none focus:border-primary tabular-nums"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                <span>To</span>
                <input
                  type="date"
                  value={customEndDate}
                  min={customStartDate || undefined}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  aria-label="Audit log end date"
                  className="px-2.5 py-1 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs font-mono text-on-surface focus:outline-none focus:border-primary tabular-nums"
                />
              </label>
            </div>
          )}

          {/* Governance Domain Filter */}
          <label className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span className="font-semibold whitespace-nowrap">Domain:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | AuditLogCategory)}
              aria-label="Filter by governance domain"
              className="px-2.5 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Domains' : cat}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-auto px-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-primary hover:border-primary transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              Clear Filters ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {/* Audit Log Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-high/45 border-b border-outline-variant/20 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              <th className="py-3 px-5">Action &amp; Resource</th>
              <th className="py-3 px-4">Actor &amp; Role</th>
              <th className="py-3 px-4">Type &amp; Domain</th>
              <th className="py-3 px-4">Severity</th>
              <th className="py-3 px-4 text-right">Timestamp</th>
              <th className="py-3 px-5 text-right">Record</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/15 text-xs">
            {visibleLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 px-5 text-center space-y-2">
                  <p className="text-sm font-semibold text-on-surface">
                    No audit events match your current filters
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Adjust your role, action type, timestamp range, or search filters to view the server-recorded trail.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity"
                    >
                      Reset Filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              visibleLogs.map((entry) => {
                const sev = getSeverityMeta(entry.resolvedSeverity);
                return (
                  <tr
                    key={entry.id}
                    onClick={() => setInspectedEntry(entry)}
                    className="hover:bg-surface-container-high/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 max-w-[330px]">
                      <p className="font-bold text-on-surface text-xs sm:text-sm truncate">
                        {entry.title}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                        {entry.description}{' '}
                        {entry.highlight && (
                          <span className="text-primary font-semibold">{entry.highlight}</span>
                        )}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-semibold text-on-surface">{entry.actor}</p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">
                        <span
                          className={
                            entry.isElevatedRole
                              ? 'text-primary font-semibold'
                              : 'text-on-surface-variant'
                          }
                        >
                          {entry.resolvedRole}
                        </span>
                        {entry.isElevatedRole && <span> · Elevated</span>}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`font-bold ${getActionTypeClass(entry.resolvedActionType)}`}
                      >
                        {entry.resolvedActionType}
                      </span>
                      <span className="text-on-surface-variant">
                        {' '}
                        · {entry.resolvedCategory}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${sev.textClass}`}
                      >
                        <span className="material-symbols-outlined text-sm">{sev.icon}</span>
                        <span>{sev.label}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-[11px] text-on-surface-variant whitespace-nowrap tabular-nums">
                      {entry.timestamp}
                    </td>

                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectedEntry(entry);
                        }}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Pagination / Count Summary */}
      {filteredLogs.length > 0 && (
        <div className="px-5 py-3 bg-surface-container-low/40 border-t border-outline-variant/15 flex items-center justify-between gap-3 text-xs text-on-surface-variant">
          <span className="tabular-nums">
            Showing {visibleLogs.length} of {filteredLogs.length} matching audit records
          </span>
          {filteredLogs.length > 8 && (
            <button
              type="button"
              onClick={() => setExpandedList((prev) => !prev)}
              className="font-bold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              {expandedList ? 'Show Compact View (8)' : `Show All ${filteredLogs.length} Events`}
            </button>
          )}
        </div>
      )}

      {/* CSV Export Configuration Modal */}
      {exportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Export Admin Audit Log as CSV"
          onClick={() => !exporting && setExportModalOpen(false)}
          className="fixed inset-0 z-[156] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-surface-container border border-outline-variant/35 p-6 shadow-2xl animate-okkhor-fade-in"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Offline Compliance Archive
                </p>
                <h3 className="font-headline text-lg font-extrabold text-on-surface mt-0.5">
                  Export Audit Log to CSV
                </h3>
              </div>
              <button
                type="button"
                disabled={exporting}
                onClick={() => setExportModalOpen(false)}
                aria-label="Close export modal"
                className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <p className="font-semibold text-on-surface">Select Export Scope</p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setExportScope('filtered')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      exportScope === 'filtered'
                        ? 'bg-primary/12 border-primary text-on-surface'
                        : 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-on-surface">Current Filtered View</span>
                      <span className="font-mono font-bold text-primary tabular-nums">
                        {filteredLogs.length} {filteredLogs.length === 1 ? 'record' : 'records'}
                      </span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant mt-1">
                      Exports records matching your active role, action type, timestamp range, and search filters.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportScope('all')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      exportScope === 'all'
                        ? 'bg-primary/12 border-primary text-on-surface'
                        : 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-on-surface">Full Server Audit Archive</span>
                      <span className="font-mono font-bold text-primary tabular-nums">
                        {enrichedLogs.length}+ records
                      </span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant mt-1">
                      Exports the complete server-retained history across all admin roles and governance domains.
                    </p>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-outline-variant/20 space-y-1.5 text-[11px] text-on-surface-variant">
                <div className="flex items-center justify-between gap-2">
                  <span>Format &amp; Encoding</span>
                  <span className="font-semibold text-on-surface">RFC-4180 CSV · UTF-8 BOM</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Filename</span>
                  <span className="font-mono text-on-surface truncate">
                    okkhor-admin-audit-log-{exportScope}-{new Date().toISOString().slice(0, 10)}.csv
                  </span>
                </div>
                <p className="pt-1 leading-relaxed">
                  Includes Event ID, ISO UTC Timestamp, Actor, Assigned Role, Elevated Flag, Action Type, Severity, Domain, Action Title, and Target Resource. Every export is logged in the audit trail.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-5 pt-4 border-t border-outline-variant/20">
              <button
                type="button"
                disabled={exporting}
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={exporting || (exportScope === 'filtered' && filteredLogs.length === 0)}
                onClick={() => void handleConfirmExportCsv()}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 disabled:opacity-40 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-base">download</span>
                <span>{exporting ? 'Generating CSV...' : 'Download CSV Archive'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Audit Record Inspection Modal */}
      {inspectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Audit Record Accountability Details"
          onClick={() => setInspectedEntry(null)}
          className="fixed inset-0 z-[155] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-surface-container border border-outline-variant/35 p-6 shadow-2xl animate-okkhor-fade-in"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Verified Governance Audit Record
                </p>
                <h3 className="font-headline text-lg font-extrabold text-on-surface mt-0.5">
                  {inspectedEntry.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedEntry(null)}
                aria-label="Close audit record details"
                className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs border-y border-outline-variant/20 py-4 my-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Record Identifier</span>
                <button
                  type="button"
                  onClick={() => void handleCopyEventId(inspectedEntry.id)}
                  className="font-mono font-semibold text-on-surface hover:text-primary inline-flex items-center gap-1"
                >
                  <span>{inspectedEntry.id}</span>
                  <span className="material-symbols-outlined text-sm">content_copy</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Actor</span>
                <span className="font-bold text-on-surface">{inspectedEntry.actor}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Assigned Role</span>
                <span className="font-bold text-primary">
                  {inspectedEntry.resolvedRole}
                  {inspectedEntry.isElevatedRole ? ' (Elevated)' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Action Type</span>
                <span
                  className={`font-bold ${getActionTypeClass(inspectedEntry.resolvedActionType)}`}
                >
                  {inspectedEntry.resolvedActionType}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Governance Domain</span>
                <span className="font-semibold text-on-surface">
                  {inspectedEntry.resolvedCategory}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Severity Classification</span>
                <span
                  className={`font-bold inline-flex items-center gap-1 ${
                    getSeverityMeta(inspectedEntry.resolvedSeverity).textClass
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {getSeverityMeta(inspectedEntry.resolvedSeverity).icon}
                  </span>
                  <span>{inspectedEntry.resolvedSeverity}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-on-surface-variant">Recorded Timestamp</span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {inspectedEntry.timestamp}
                </span>
              </div>
              <div className="pt-2 border-t border-outline-variant/15">
                <span className="text-on-surface-variant block mb-1">Action Summary</span>
                <p className="text-on-surface leading-relaxed">
                  <strong>{inspectedEntry.actor}</strong> {inspectedEntry.description}{' '}
                  {inspectedEntry.highlight && (
                    <span className="text-primary font-semibold">{inspectedEntry.highlight}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              {canExport && (
                <button
                  type="button"
                  onClick={() => {
                    const csv = buildCsv(
                      [
                        'Event ID',
                        'Timestamp',
                        'ISO Timestamp',
                        'Action Type',
                        'Severity',
                        'Domain',
                        'Actor',
                        'Role',
                        'Action',
                        'Details',
                        'Target',
                      ],
                      [
                        [
                          inspectedEntry.id,
                          inspectedEntry.timestamp,
                          inspectedEntry.createdAt ?? new Date(inspectedEntry.resolvedTimeMs).toISOString(),
                          inspectedEntry.resolvedActionType,
                          inspectedEntry.resolvedSeverity,
                          inspectedEntry.resolvedCategory,
                          inspectedEntry.actor,
                          inspectedEntry.resolvedRole,
                          inspectedEntry.title,
                          inspectedEntry.description,
                          inspectedEntry.highlight ?? '',
                        ],
                      ]
                    );
                    downloadFile(`${inspectedEntry.id}-audit.csv`, csv, 'text/csv;charset=utf-8;');
                    onNotify(`Exported audit record ${inspectedEntry.id}.`, 'info');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary whitespace-nowrap shrink-0"
                >
                  Export Record CSV
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectedEntry(null)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold whitespace-nowrap shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

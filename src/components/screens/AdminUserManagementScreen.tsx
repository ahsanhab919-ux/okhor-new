import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { PlatformLearner } from '../../types/adminRbac';
import { AdminPanelShell } from '../AdminPanelShell';
import { ScholarAvatar } from '../ScholarAvatar';

export const AdminUserManagementScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    governance,
    refreshGovernance,
    updatePlatformLearner,
    toggleLoginAuditIpLock,
  } = useAdminAuth();

  const [planFilter, setPlanFilter] = useState<'All' | 'Premium' | 'Free'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingLearner, setEditingLearner] = useState<PlatformLearner | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  const learners = governance?.learners ?? [];
  const loginAudits = governance?.loginAudits ?? [];

  const filteredLearners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return learners.filter((u) => {
      const matchesPlan = planFilter === 'All' || u.plan === planFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q);
      return matchesPlan && matchesQuery;
    });
  }, [learners, planFilter, searchQuery]);

  const suspendedCount = useMemo(
    () => 40 + learners.filter((u) => u.status === 'Suspended').length,
    [learners]
  );

  const handleToggleSuspend = async (learner: PlatformLearner) => {
    setBusyId(learner.id);
    const nextStatus: PlatformLearner['status'] =
      learner.status === 'Suspended' ? 'Active' : 'Suspended';
    const res = await updatePlatformLearner(learner.id, { status: nextStatus });
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Could not update account status.', 'warning');
      return;
    }
    showToast(
      nextStatus === 'Suspended'
        ? `Suspended ${learner.name}.`
        : `Reactivated ${learner.name}.`,
      nextStatus === 'Suspended' ? 'warning' : 'success'
    );
  };

  const handleRoleUpdate = async (learner: PlatformLearner, role: PlatformLearner['role']) => {
    setBusyId(learner.id);
    const res = await updatePlatformLearner(learner.id, { role });
    setBusyId(null);
    setEditingLearner(null);
    if (!res.ok) {
      showToast(res.error || 'Could not update learner role.', 'warning');
      return;
    }
    showToast(`Updated ${learner.name} to ${role}.`, 'success');
  };

  const handleToggleIpLock = async (auditId: string, ip: string) => {
    setBusyId(auditId);
    const res = await toggleLoginAuditIpLock(auditId);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Could not toggle IP lock.', 'warning');
      return;
    }
    showToast(`Updated security lock rule for ${ip}.`, 'info');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-users"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="User Governance"
      sidebarIcon="group"
      topSearchPlaceholder="Search learners, emails, roles..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Platform Governance / User Management
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Learner &amp; Member Governance
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Manage platform learners, adjust community roles, suspend abusive accounts, and monitor login security.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-surface-container border border-outline-variant/20 rounded-xl p-1 shrink-0">
          {(['All', 'Premium', 'Free'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setPlanFilter(filter)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                planFilter === filter
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {filter === 'All' ? 'All Users' : filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Total Learners</p>
          <div className="font-headline text-2xl font-extrabold text-on-surface tabular-nums mt-1">
            12,482
          </div>
          <p className="text-xs text-emerald-400 font-semibold mt-1 tabular-nums">+12% monthly growth</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Active Sessions</p>
          <div className="font-headline text-2xl font-extrabold text-primary tabular-nums mt-1">
            1,204
          </div>
          <p className="text-xs text-on-surface-variant mt-1">Currently reading &amp; streaming</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Suspended Accounts</p>
          <div className="font-headline text-2xl font-extrabold text-error tabular-nums mt-1">
            {suspendedCount}
          </div>
          <p className="text-xs text-on-surface-variant mt-1">Under moderation review</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-semibold text-on-surface-variant">Premium Conversion</p>
          <div className="font-headline text-2xl font-extrabold text-tertiary tabular-nums mt-1">
            18.4%
          </div>
          <p className="text-xs text-on-surface-variant mt-1 tabular-nums">Target benchmark: 20.0%</p>
        </div>
      </div>

      {/* Main Split: User Table + Login Audit Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* User Directory Table */}
        <section className="xl:col-span-8 rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/15 flex items-center justify-between gap-3">
            <h2 className="font-headline font-bold text-base text-on-surface">
              Platform Accounts
            </h2>
            <span className="text-xs text-on-surface-variant tabular-nums">
              Showing {filteredLearners.length} of {learners.length} curated records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-high/50 border-b border-outline-variant/15 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                  <th className="px-5 py-3.5">Learner</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Plan · Role</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15">
                {filteredLearners.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-on-surface-variant">
                      No platform accounts match your search filter.
                    </td>
                  </tr>
                ) : (
                  filteredLearners.map((learner) => (
                    <tr
                      key={learner.id}
                      className="hover:bg-surface-container-high/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <ScholarAvatar name={learner.name} initials={learner.initials} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-on-surface truncate">
                              {learner.name}
                            </p>
                            <p className="text-xs font-mono text-on-surface-variant truncate">
                              {learner.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            learner.status === 'Active'
                              ? 'text-emerald-400'
                              : learner.status === 'Suspended'
                                ? 'text-error'
                                : 'text-tertiary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            {learner.status === 'Active'
                              ? 'check_circle'
                              : learner.status === 'Suspended'
                                ? 'block'
                                : 'schedule'}
                          </span>
                          {learner.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span
                          className={
                            learner.plan === 'Premium'
                              ? 'font-bold text-primary'
                              : 'font-semibold text-on-surface-variant'
                          }
                        >
                          {learner.plan}
                        </span>
                        <span className="mx-1.5 text-outline">·</span>
                        <span className="text-on-surface">{learner.role}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === learner.id}
                            onClick={() => setEditingLearner(learner)}
                            className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors whitespace-nowrap"
                          >
                            Edit Role
                          </button>
                          <button
                            type="button"
                            disabled={busyId === learner.id}
                            onClick={() => void handleToggleSuspend(learner)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                              learner.status === 'Suspended'
                                ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                                : 'bg-error/15 text-error hover:bg-error/25'
                            }`}
                          >
                            {learner.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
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

        {/* Login Security Audit Feed */}
        <aside className="xl:col-span-4 rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-outline-variant/15">
            <h2 className="font-headline font-bold text-base text-on-surface">Login Audit Log</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Recent platform authentication events &amp; IP controls
            </p>
          </div>
          <div className="divide-y divide-outline-variant/15 flex-1">
            {loginAudits.map((log) => (
              <div key={log.id} className="px-5 py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-on-surface truncate">{log.name}</span>
                  <span className="text-[11px] font-mono text-outline shrink-0">{log.timeAgo}</span>
                </div>
                <p className="text-xs font-mono text-on-surface-variant tabular-nums">
                  {log.device} · {log.ip}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span
                    className={`text-xs font-bold ${
                      log.outcome === 'Success' ? 'text-emerald-400' : 'text-error'
                    }`}
                  >
                    {log.outcome === 'Success'
                      ? 'Authenticated'
                      : `Failed (${log.failCount ?? 1}x)`}
                  </span>
                  {log.outcome === 'Failed' && (
                    <button
                      type="button"
                      disabled={busyId === log.id}
                      onClick={() => void handleToggleIpLock(log.id, log.ip)}
                      className={`text-xs font-bold underline transition-colors ${
                        log.ipLocked
                          ? 'text-tertiary hover:text-on-surface'
                          : 'text-error hover:text-on-surface'
                      }`}
                    >
                      {log.ipLocked ? 'IP Locked (Unlock)' : 'Lock IP'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-outline-variant/15 bg-surface-container-high/40">
            <button
              type="button"
              onClick={() => navigate('permissions', { transition: 'none' })}
              className="w-full py-2.5 rounded-xl bg-surface-container border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors"
            >
              Open Full RBAC Security Log
            </button>
          </div>
        </aside>
      </div>

      {/* Edit Role Modal */}
      {editingLearner && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingLearner(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-surface-container border border-outline-variant/30 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-lg text-on-surface">Edit Platform Role</h3>
              <button
                type="button"
                onClick={() => setEditingLearner(null)}
                className="p-1 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Assign platform community privileges for{' '}
              <strong className="text-on-surface">{editingLearner.name}</strong> (
              {editingLearner.email}).
            </p>
            <div className="space-y-2">
              {(['Learner', 'Researcher', 'Moderator'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  disabled={busyId === editingLearner.id}
                  onClick={() => void handleRoleUpdate(editingLearner, role)}
                  className={`w-full px-4 py-3 rounded-xl text-left text-sm font-bold flex items-center justify-between border transition-colors ${
                    editingLearner.role === role
                      ? 'bg-primary/15 border-primary text-primary'
                      : 'bg-surface-container-high border-outline-variant/20 text-on-surface hover:border-primary/40'
                  }`}
                >
                  <span>{role}</span>
                  {editingLearner.role === role && (
                    <span className="material-symbols-outlined text-base">check</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminPanelShell>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import {
  ADMIN_PERMISSIONS_CATALOG,
  AdminPermission,
  AdminRoleId,
  ResourcePolicyVisibility,
} from '../../types/adminRbac';
import { downloadAuditLogCsv } from '../../utils/fileExports';
import { ScholarAvatar } from '../ScholarAvatar';
import { AdminPanelShell } from '../AdminPanelShell';

const VISIBILITY_OPTIONS: ResourcePolicyVisibility[] = ['PUBLIC', 'SUBSCRIBER', 'PRIVATE'];

const ROLE_OPTIONS: AdminRoleId[] = [
  'Super Admin',
  'Admin',
  'Editor',
  'Reviewer',
  'Finance Manager',
];

export const PermissionsAccessControlScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    rbac,
    hasPermission,
    refreshRbac,
    createAdminUser,
    updateAdminUserRole,
    revokeAdminUser,
    updateRolePermissions,
    updateAdminPolicy,
  } = useAdminAuth();

  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<AdminRoleId>('Editor');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [teamSearch, setTeamSearch] = useState('');

  const inviteInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (session && !rbac) {
      void refreshRbac();
    }
  }, [session, rbac, refreshRbac]);

  const accounts = rbac?.accounts ?? [];
  const roles = rbac?.roles ?? [];
  const policies = rbac?.policies ?? [];
  const auditLogs = rbac?.auditLogs ?? [];

  const canManageUsers = hasPermission('users:manage');
  const canManageRoles = hasPermission('roles:manage');
  const canExportAudit = hasPermission('audit:export');
  const isSuperAdmin = session?.role === 'Super Admin';

  const onlineCount = useMemo(() => accounts.filter((a) => a.online).length, [accounts]);
  const loginEnabledCount = useMemo(
    () => accounts.filter((a) => a.hasPasswordAuth).length,
    [accounts]
  );

  const filteredAccounts = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q)
    );
  }, [accounts, teamSearch]);

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) {
      showToast('Your role does not have permission to provision accounts.', 'warning');
      return;
    }
    const cleanEmail = staffEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('Enter a valid institutional email address.', 'warning');
      return;
    }
    if (staffPassword && staffPassword.length < 8) {
      showToast('Sign-in password must be at least 8 characters.', 'warning');
      return;
    }

    setBusyAction('create-user');
    const result = await createAdminUser({
      name: staffName.trim(),
      email: cleanEmail,
      role: staffRole,
      password: staffPassword || undefined,
    });
    setBusyAction(null);

    if (!result.ok) {
      showToast(result.error || 'Could not provision account.', 'warning');
      return;
    }

    showToast(
      staffPassword
        ? `Provisioned ${cleanEmail} as ${staffRole} with Okkhor Admin login.`
        : `Added ${cleanEmail} to directory as ${staffRole}.`,
      'success'
    );
    setStaffName('');
    setStaffEmail('');
    setStaffPassword('');
  };

  const handleRoleChange = async (accountId: string, nextRole: AdminRoleId) => {
    setBusyAction(`role-${accountId}`);
    const result = await updateAdminUserRole(accountId, nextRole);
    setBusyAction(null);
    if (!result.ok) {
      showToast(result.error || 'Role update failed.', 'warning');
      return;
    }
    showToast(`Updated account role to ${nextRole}.`, 'success');
  };

  const handleRevokeAccount = async (accountId: string, accountName: string) => {
    setBusyAction(`revoke-${accountId}`);
    const result = await revokeAdminUser(accountId);
    setBusyAction(null);
    if (!result.ok) {
      showToast(result.error || 'Could not revoke account.', 'warning');
      return;
    }
    showToast(`Revoked access and terminated sessions for ${accountName}.`, 'info');
  };

  const handleToggleRolePermission = async (
    roleId: AdminRoleId,
    currentPerms: AdminPermission[],
    permission: AdminPermission
  ) => {
    if (!canManageRoles) {
      showToast('Your role lacks permission to edit the RBAC matrix.', 'warning');
      return;
    }
    const exists = currentPerms.includes(permission);
    const nextPerms = exists
      ? currentPerms.filter((p) => p !== permission)
      : [...currentPerms, permission];

    setBusyAction(`perm-${roleId}-${permission}`);
    const result = await updateRolePermissions(roleId, nextPerms);
    setBusyAction(null);
    if (!result.ok) {
      showToast(result.error || 'Could not update role permissions.', 'warning');
      return;
    }
    showToast(
      `${exists ? 'Removed' : 'Granted'} "${permission}" on ${roleId}.`,
      'success'
    );
  };

  const handlePolicyVisibility = async (policyId: string, visibility: ResourcePolicyVisibility) => {
    if (!canManageRoles) {
      showToast('Your role lacks permission to modify repository visibility policies.', 'warning');
      return;
    }
    setBusyAction(`policy-${policyId}`);
    const result = await updateAdminPolicy(policyId, visibility);
    setBusyAction(null);
    if (!result.ok) {
      showToast(result.error || 'Could not update repository policy.', 'warning');
      return;
    }
    showToast(`Updated repository policy to ${visibility}.`, 'success');
  };

  return (
    <AdminPanelShell
      activeScreen="permissions"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="RBAC Governance"
      sidebarIcon="admin_panel_settings"
      topSearchPlaceholder="Filter admin accounts..."
      topSearchValue={teamSearch}
      onTopSearchChange={setTeamSearch}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">
            <span>Okkhor Admin</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span>Security</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span className="text-primary">Role-Based Access Control</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Role-Based Access Management
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Provision admin accounts, enforce granular role permissions, and audit live security events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('tasks', { transition: 'none' })}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">assignment_ind</span>
            <span>Task Delegation</span>
          </button>
          <button
            type="button"
            disabled={!canExportAudit}
            onClick={() => {
              downloadAuditLogCsv(auditLogs);
              showToast(`Downloaded ${auditLogs.length} security audit entries as CSV.`, 'success');
            }}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">file_download</span>
            <span>Export Audit CSV</span>
          </button>
          <button
            type="button"
            disabled={!canManageUsers}
            onClick={() => inviteInputRef.current?.focus()}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">person_add</span>
            <span>Provision Account</span>
          </button>
        </div>
      </div>

      {/* Role-Based Permission Matrix */}
      <section className="mb-6 rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
        <div className="p-5 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">shield_person</span>
            </div>
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                RBAC Permission Matrix
              </h2>
              <p className="text-xs text-on-surface-variant">
                Every toggle updates server-enforced access checks in real time across all admin modules.
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-lg bg-surface-container-high border border-outline-variant/20 text-[11px] font-bold text-on-surface-variant self-start sm:self-auto">
            {canManageRoles ? 'Editable by your role' : 'Read-Only View'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container-lowest/35">
                <th className="py-3.5 pl-5 pr-4 min-w-[210px]">Permission</th>
                {roles.map((role) => (
                  <th key={role.id} className="py-3.5 px-3 text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <span>{role.id}</span>
                      {role.locked && (
                        <span
                          className="material-symbols-outlined text-xs text-primary"
                          title="Locked against lockout"
                        >
                          lock
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-xs">
              {ADMIN_PERMISSIONS_CATALOG.map((perm) => (
                <tr key={perm.id} className="hover:bg-surface-container-high/40 transition-colors">
                  <td className="py-3.5 pl-5 pr-4">
                    <div className="font-bold text-on-surface">{perm.label}</div>
                    <div className="text-[11px] text-on-surface-variant mt-0.5">
                      {perm.description}
                    </div>
                  </td>
                  {roles.map((role) => {
                    const enabled = role.permissions.includes(perm.id);
                    const disabled = role.locked || !canManageRoles || busyAction === `perm-${role.id}-${perm.id}`;
                    return (
                      <td key={`${role.id}-${perm.id}`} className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`${perm.label} for ${role.id}`}
                          disabled={disabled}
                          onClick={() =>
                            void handleToggleRolePermission(role.id, role.permissions, perm.id)
                          }
                          className={`inline-flex items-center justify-center w-9 h-6 rounded-lg border transition-all ${
                            enabled
                              ? 'bg-primary/20 border-primary/50 text-primary'
                              : 'bg-surface-container-high border-outline-variant/25 text-outline'
                          } ${
                            disabled
                              ? 'opacity-65 cursor-not-allowed'
                              : 'hover:border-primary cursor-pointer'
                          }`}
                        >
                          <span className="material-symbols-outlined text-base">
                            {enabled ? 'check' : 'remove'}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 12-Col Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 4 Columns: Provision Admin/Staff Form + Repository Access Policies */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          <form
            onSubmit={handleProvisionSubmit}
            className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">group_add</span>
              </div>
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Provision Admin / Staff Account
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Create role-scoped Okkhor Admin Panel credentials
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Dr. Nusrat Rahman"
                disabled={!canManageUsers}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Admin / Staff Email
              </label>
              <input
                ref={inviteInputRef}
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="editor@okkhor.org"
                disabled={!canManageUsers}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                RBAC Role
              </label>
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as AdminRoleId)}
                disabled={!canManageUsers}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-semibold text-on-surface focus:outline-none focus:border-primary disabled:opacity-50"
              >
                {ROLE_OPTIONS.map((roleOpt) => (
                  <option
                    key={roleOpt}
                    value={roleOpt}
                    disabled={roleOpt === 'Super Admin' && !isSuperAdmin}
                  >
                    {roleOpt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Panel Sign-In Password (min. 8 chars)
              </label>
              <div className="relative">
                <input
                  type={showStaffPassword ? 'text' : 'password'}
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Set password to enable panel login"
                  disabled={!canManageUsers}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowStaffPassword((p) => !p)}
                  aria-label={showStaffPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-base">
                    {showStaffPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              <p className="text-[11px] text-on-surface-variant mt-1">
                Stored server-side with salted scrypt hashing. Leave blank for directory-only record.
              </p>
            </div>

            <button
              type="submit"
              disabled={!canManageUsers || busyAction === 'create-user'}
              className="w-full py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 disabled:opacity-50 transition-all"
            >
              {busyAction === 'create-user' ? 'Provisioning...' : 'Provision Account'}
            </button>
          </form>

          {/* Repository Access Visibility Controls */}
          <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                Repository Access Policies
              </h2>
              <p className="text-xs text-on-surface-variant">
                Policy updates require <span className="font-semibold">Configure RBAC &amp; Policies</span>
              </p>
            </div>

            <div className="space-y-3">
              {policies.map((policy) => (
                <div
                  key={policy.id}
                  className="p-3.5 rounded-xl bg-surface-container-high/60 border border-outline-variant/15 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">{policy.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-on-surface">{policy.title}</div>
                      <div className="text-[11px] text-on-surface-variant">{policy.subtitle}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-container-lowest border border-outline-variant/20">
                    {VISIBILITY_OPTIONS.map((vis) => {
                      const active = policy.visibility === vis;
                      return (
                        <button
                          key={vis}
                          type="button"
                          disabled={!canManageRoles || busyAction === `policy-${policy.id}`}
                          onClick={() => void handlePolicyVisibility(policy.id, vis)}
                          className={`py-1 rounded-md text-[10px] font-bold tracking-wider transition-all disabled:cursor-not-allowed ${
                            active
                              ? vis === 'PUBLIC'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : vis === 'SUBSCRIBER'
                                  ? 'bg-primary text-on-primary-container'
                                  : 'bg-error/20 text-error'
                              : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {vis}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 8 Columns: Active Admin & Staff Accounts + Security Audit Log */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          <section className="rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
            <div className="p-5 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Admin &amp; Staff Directory
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                  {onlineCount} Active
                </span>
                <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold">
                  {loginEnabledCount} Panel Logins
                </span>
              </div>

              <div className="relative sm:w-56">
                <span className="material-symbols-outlined text-base text-outline absolute left-3 top-1/2 -translate-y-1/2">
                  search
                </span>
                <input
                  type="search"
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Search accounts or roles..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container-lowest/30">
                    <th className="py-3.5 pl-5 pr-3">Account</th>
                    <th className="py-3.5 px-3">RBAC Role</th>
                    <th className="py-3.5 px-3">Auth Access</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Revoke</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15 text-sm">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-on-surface-variant">
                        No accounts match that filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((member) => {
                      const isSelf = member.id === session?.id;
                      const roleDisabled =
                        !canManageUsers ||
                        Boolean(member.isEnvPrimary) ||
                        (member.role === 'Super Admin' && !isSuperAdmin) ||
                        busyAction === `role-${member.id}`;
                      const revokeDisabled =
                        !canManageUsers ||
                        isSelf ||
                        Boolean(member.isEnvPrimary) ||
                        (member.role === 'Super Admin' && !isSuperAdmin) ||
                        busyAction === `revoke-${member.id}`;

                      return (
                        <tr
                          key={member.id}
                          className="hover:bg-surface-container-high/45 transition-colors"
                        >
                          <td className="py-4 pl-5 pr-3">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <ScholarAvatar
                                name={member.name}
                                initials={member.initials}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-on-surface truncate flex items-center gap-1.5">
                                  <span>{member.name}</span>
                                  {isSelf && (
                                    <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-bold">
                                      You
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-on-surface-variant truncate">
                                  {member.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-3">
                            <select
                              value={member.role}
                              disabled={roleDisabled}
                              onChange={(e) =>
                                void handleRoleChange(member.id, e.target.value as AdminRoleId)
                              }
                              aria-label={`Role for ${member.name}`}
                              className="bg-surface-container-high border border-outline-variant/25 rounded-lg px-2.5 py-1 text-xs font-bold text-on-surface focus:outline-none focus:border-primary disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {ROLE_OPTIONS.map((roleOpt) => (
                                <option
                                  key={roleOpt}
                                  value={roleOpt}
                                  disabled={roleOpt === 'Super Admin' && !isSuperAdmin}
                                >
                                  {roleOpt}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap">
                            <div className="flex flex-col gap-0.5">
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                  member.hasPasswordAuth
                                    ? 'text-emerald-400'
                                    : 'text-on-surface-variant'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    member.hasPasswordAuth ? 'bg-emerald-400' : 'bg-outline-variant'
                                  }`}
                                />
                                {member.hasPasswordAuth ? 'Panel Login Active' : 'Directory Only'}
                              </span>
                              <span className="text-[10px] text-on-surface-variant">
                                {member.createdAt}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 pl-3 pr-5 text-right">
                            <button
                              type="button"
                              disabled={revokeDisabled}
                              onClick={() => void handleRevokeAccount(member.id, member.name)}
                              title={
                                isSelf
                                  ? 'Cannot revoke your own active session'
                                  : `Revoke access for ${member.name}`
                              }
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            >
                              <span className="material-symbols-outlined text-lg">delete</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Security Audit Log */}
          <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Server Security Audit Log
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Chronological record of admin sign-ins, RBAC matrix edits, and blocked actions
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold">
                Server Stream
              </span>
            </div>

            <div className="space-y-3">
              {auditLogs.slice(0, 8).map((entry) => {
                const iconName =
                  entry.tone === 'error'
                    ? 'gpp_bad'
                    : entry.tone === 'tertiary'
                      ? 'security'
                      : 'verified_user';
                const badgeTone =
                  entry.tone === 'error'
                    ? 'bg-error/15 text-error'
                    : entry.tone === 'tertiary'
                      ? 'bg-tertiary/15 text-tertiary'
                      : 'bg-primary/15 text-primary';
                return (
                  <div
                    key={entry.id}
                    className="flex items-start gap-3.5 p-3.5 rounded-xl bg-surface-container-high/55 border border-outline-variant/15"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${badgeTone}`}
                    >
                      <span className="material-symbols-outlined text-base">{iconName}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface">{entry.title}</span>
                        <span className="text-[10px] font-mono font-semibold text-outline uppercase">
                          {entry.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        <strong className="text-on-surface">{entry.actor}</strong>{' '}
                        {entry.description}{' '}
                        {entry.highlight && (
                          <span className="text-primary font-semibold">{entry.highlight}</span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </AdminPanelShell>
  );
};

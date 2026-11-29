import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CollaboratorRole, ResourcePolicyVisibility } from '../../data/scholarOsData';
import { downloadAuditLogCsv } from '../../utils/fileExports';
import { ScholarAvatar } from '../ScholarAvatar';
import { ScholarOsShell } from '../ScholarOsShell';

const VISIBILITY_OPTIONS: ResourcePolicyVisibility[] = ['PUBLIC', 'SUBSCRIBER', 'PRIVATE'];

export const PermissionsAccessControlScreen: React.FC = () => {
  const {
    collaborators,
    inviteCollaborator,
    updateCollaboratorRole,
    removeCollaborator,
    resourcePolicies,
    updateResourcePolicyVisibility,
    auditLogs,
    showToast,
  } = useApp();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<CollaboratorRole>('Reviewer');
  const [teamSearch, setTeamSearch] = useState('');

  const inviteInputRef = useRef<HTMLInputElement | null>(null);

  const onlineCount = useMemo(
    () => collaborators.filter((c) => c.online).length,
    [collaborators]
  );

  const filteredCollaborators = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return collaborators;
    return collaborators.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q)
    );
  }, [collaborators, teamSearch]);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      showToast('Enter a valid institutional email address.', 'warning');
      return;
    }
    inviteCollaborator(inviteEmail, inviteRole);
    setInviteEmail('');
  };

  return (
    <ScholarOsShell
      activeScreen="permissions"
      sidebarTitle="Okkhor"
      sidebarSubtitle="Enterprise Admin"
      sidebarIcon="terminal"
      topSearchPlaceholder="Filter collaborators..."
      topSearchValue={teamSearch}
      onTopSearchChange={setTeamSearch}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">
            <span>Admin</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span>System Settings</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span className="text-primary">Permissions</span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Permissions &amp; Access Control
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Configure repository visibility policies, manage scholar roles, and monitor audit events.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              downloadAuditLogCsv(auditLogs);
              showToast(`Downloaded ${auditLogs.length} security audit entries as CSV.`, 'success');
            }}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">file_download</span>
            <span>Export Log</span>
          </button>
          <button
            type="button"
            onClick={() => inviteInputRef.current?.focus()}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">person_add</span>
            <span>Invite Member</span>
          </button>
        </div>
      </div>

      {/* 12-Col Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 4 Columns: Invite Form + Repository Access Policies */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          {/* Invite Collaborator */}
          <form
            onSubmit={handleInviteSubmit}
            className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">group_add</span>
              </div>
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Invite Collaborator
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Grant scoped Scholar OS repository access
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Institutional Email
              </label>
              <input
                ref={inviteInputRef}
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="dr.rahman@du.ac.bd"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Access Role
              </label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as CollaboratorRole)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="Owner">Owner — Full Administrative Control</option>
                <option value="Editor">Editor — Upload &amp; Modify Vault Assets</option>
                <option value="Reviewer">Reviewer — Read &amp; Peer Annotate</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all"
            >
              Send Invitation
            </button>
          </form>

          {/* Repository Access Visibility Controls */}
          <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                Repository Access
              </h2>
              <p className="text-xs text-on-surface-variant">
                Policy updates sync immediately with the Research Vault
              </p>
            </div>

            <div className="space-y-3">
              {resourcePolicies.map((policy) => (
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
                          onClick={() => updateResourcePolicyVisibility(policy.id, vis)}
                          className={`py-1 rounded-md text-[10px] font-bold tracking-wider transition-all ${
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

        {/* Right 8 Columns: Active Collaborators Table + Security Audit Log */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* Active Collaborators */}
          <section className="rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
            <div className="p-5 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Active Collaborators
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                  {onlineCount} Online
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
                  placeholder="Search team members..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container-lowest/30">
                    <th className="py-3.5 pl-5 pr-3">Scholar</th>
                    <th className="py-3.5 px-3">Role</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Revoke</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15 text-sm">
                  {filteredCollaborators.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-on-surface-variant">
                        No collaborators match that filter.
                      </td>
                    </tr>
                  ) : (
                    filteredCollaborators.map((member) => (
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
                              <div className="font-semibold text-on-surface truncate">
                                {member.name}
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
                            onChange={(e) =>
                              updateCollaboratorRole(member.id, e.target.value as CollaboratorRole)
                            }
                            aria-label={`Role for ${member.name}`}
                            className="bg-surface-container-high border border-outline-variant/25 rounded-lg px-2.5 py-1 text-xs font-bold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                          >
                            <option value="Owner">Owner</option>
                            <option value="Editor">Editor</option>
                            <option value="Reviewer">Reviewer</option>
                          </select>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                member.online ? 'bg-emerald-400' : 'bg-outline-variant'
                              }`}
                            />
                            {member.status}
                          </span>
                        </td>
                        <td className="py-4 pl-3 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() => removeCollaborator(member.id)}
                            title={`Remove ${member.name}`}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                          >
                            <span className="material-symbols-outlined text-lg">delete</span>
                          </button>
                        </td>
                      </tr>
                    ))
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
                  Security Audit Log
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Chronological record of role changes, invites, and repository policy updates
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold">
                Live Stream
              </span>
            </div>

            <div className="space-y-3.5">
              {auditLogs.slice(0, 6).map((entry) => {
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
    </ScholarOsShell>
  );
};

import { FormEvent, useMemo, useRef, useState } from 'react';
import { ASSETS } from '../data/initialData';
import { CollaboratorRecord, RepositoryAccessItem, ScreenId, TransitionType } from '../types';
import { downloadCsv } from '../utils/exportHelpers';
import { ScholarShell } from '../components/layout/ScholarShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface PermissionsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  collaborators: CollaboratorRecord[];
  onInviteCollaborator: (email: string, role: CollaboratorRecord['role']) => void;
  onUpdateCollaboratorRole: (id: string, role: CollaboratorRecord['role']) => void;
  onRemoveCollaborator: (id: string) => void;
  repositories: RepositoryAccessItem[];
  onChangeRepoVisibility: (id: string, visibility: RepositoryAccessItem['visibility']) => void;
}

export function PermissionsScreen({
  onNavigate,
  onNotify,
  collaborators,
  onInviteCollaborator,
  onUpdateCollaboratorRole,
  onRemoveCollaborator,
  repositories,
  onChangeRepoVisibility,
}: PermissionsScreenProps) {
  const emailInputRef = useRef<HTMLInputElement>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<CollaboratorRecord['role']>('Editor');
  const [teamFilter, setTeamFilter] = useState('');
  const [auditEntries, setAuditEntries] = useState([
    {
      time: '10:00 AM',
      actor: 'Sarah Mitchell',
      summary: 'Changed visibility of Linguistic Data Sets to Private',
      dot: 'primary' as const,
    },
    {
      time: '09:42 AM',
      actor: 'System Shell',
      summary: 'Granted Editor permissions to 3 new invitees',
      dot: 'tertiary' as const,
    },
    {
      time: 'Yesterday, 06:15 PM',
      actor: 'Dr. Arnab Sen',
      summary: 'Updated global repository backup policy and SSH keys',
      dot: 'outline' as const,
    },
  ]);

  const filteredCollaborators = useMemo(() => {
    const q = teamFilter.toLowerCase().trim();
    if (!q) return collaborators;
    return collaborators.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q),
    );
  }, [collaborators, teamFilter]);

  const handleInviteSubmit = (e: FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim();
    if (!email || !email.includes('@')) {
      onNotify('Valid Email Required', 'Please enter an institutional email address.', 'warning');
      return;
    }
    onInviteCollaborator(email, inviteRole);
    setAuditEntries((prev) => [
      {
        time: 'Just now',
        actor: 'Administrator',
        summary: `Invited ${email} with ${inviteRole} access`,
        dot: 'primary',
      },
      ...prev,
    ]);
    setInviteEmail('');
  };

  const handleVisibilitySwitch = (repo: RepositoryAccessItem, vis: RepositoryAccessItem['visibility']) => {
    onChangeRepoVisibility(repo.id, vis);
    setAuditEntries((prev) => [
      {
        time: 'Just now',
        actor: 'Administrator',
        summary: `Changed visibility of ${repo.name} to ${vis}`,
        dot: 'tertiary',
      },
      ...prev,
    ]);
  };

  const handleExportLog = () => {
    downloadCsv(
      'okkhor-security-audit-log.csv',
      ['Timestamp', 'Actor', 'Event'],
      auditEntries.map((a) => [a.time, a.actor, a.summary]),
    );
    onNotify('Audit Log Exported', 'Security access log downloaded as CSV.');
  };

  return (
    <ScholarShell variant="permissions" activeScreen="permissions" onNavigate={onNavigate} onNotify={onNotify}>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto pb-24">
        {/* Header with Breadcrumb */}
        <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <nav className="flex items-center gap-2 text-[#c2c6d6] text-sm font-medium">
              <button
                type="button"
                onClick={() => onNavigate('dashboard', 'push_back')}
                className="hover:text-white transition-colors"
              >
                Admin
              </button>
              <span className="material-symbols-outlined text-xs">chevron_right</span>
              <button
                type="button"
                onClick={() => onNavigate('settings', 'push_back')}
                className="hover:text-white transition-colors"
              >
                <span>System Settings</span>
              </button>
              <span className="material-symbols-outlined text-xs">chevron_right</span>
              <span className="text-[#adc6ff]">Permissions</span>
            </nav>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight font-headline text-[#dfe2eb]">
              Permissions &amp; Access Control
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportLog}
              className="bg-[#262a31] hover:bg-[#31353c] text-[#dfe2eb] px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all font-medium active:scale-95 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-xl">file_download</span>
              <span>Export Log</span>
            </button>
            <button
              type="button"
              onClick={() => emailInputRef.current?.focus()}
              className="technical-gradient text-[#00285d] px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all font-bold active:scale-95 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-xl">person_add</span>
              <span>Invite Member</span>
            </button>
          </div>
        </header>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* Left Column */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {/* Invite Panel */}
            <section className="bg-[#1c2026] rounded-xl p-6 shadow-xl relative overflow-hidden">
              <h3 className="text-lg font-bold font-headline mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#adc6ff]">mail</span>
                Invite Collaborator
              </h3>
              <form onSubmit={handleInviteSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#c2c6d6] uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    ref={emailInputRef}
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@institute.edu"
                    className="w-full bg-[#262a31] border-none ring-1 ring-[#424754]/40 focus:ring-2 focus:ring-[#adc6ff] rounded-lg px-4 py-2.5 text-sm placeholder-[#8c909f] transition-all outline-none text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#c2c6d6] uppercase tracking-wider mb-1.5">
                    Assign Role
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as CollaboratorRecord['role'])}
                    aria-label="Assign collaborator role"
                    className="w-full bg-[#262a31] border-none ring-1 ring-[#424754]/40 focus:ring-2 focus:ring-[#adc6ff] rounded-lg px-4 py-2.5 text-sm outline-none text-white"
                  >
                    <option value="Reviewer">Reviewer (Read-only)</option>
                    <option value="Editor">Editor (Content Access)</option>
                    <option value="Owner">Owner (Full Control)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#4d8eff]/15 hover:bg-[#4d8eff]/25 text-[#adc6ff] border border-[#adc6ff]/30 font-bold py-3 rounded-lg transition-all active:scale-95"
                >
                  Send Invitation
                </button>
              </form>
            </section>

            {/* Resource Visibility Manager */}
            <section className="bg-[#1c2026] rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold font-headline flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#ffb786]">folder_shared</span>
                  Repository Access
                </h3>
                <span className="text-xs text-[#c2c6d6] font-mono tabular-nums">
                  {repositories.length} Active
                </span>
              </div>
              <div className="space-y-4">
                {repositories.map((repo) => (
                  <div key={repo.id} className="p-4 bg-[#181c22] rounded-lg space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-[#dfe2eb] text-sm">{repo.name}</h4>
                        <p className="text-xs text-[#c2c6d6]">{repo.description}</p>
                      </div>
                      <span className="material-symbols-outlined text-[#adc6ff] text-xl">{repo.icon}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {(['PUBLIC', 'SUBSCRIBER', 'PRIVATE'] as const).map((vis) => {
                        const active = repo.visibility === vis;
                        return (
                          <button
                            key={vis}
                            type="button"
                            onClick={() => handleVisibilitySwitch(repo, vis)}
                            className={`flex-1 text-[10px] font-bold py-1.5 rounded transition-colors ${
                              active
                                ? vis === 'SUBSCRIBER'
                                  ? 'bg-[#ffb786]/20 text-[#ffb786] ring-1 ring-[#ffb786]/40'
                                  : 'bg-[#adc6ff]/20 text-[#adc6ff] ring-1 ring-[#adc6ff]/40'
                                : 'bg-[#31353c] text-[#c2c6d6] hover:text-white'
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

          {/* Collaborator List Column */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <section className="bg-[#1c2026] rounded-xl overflow-hidden flex flex-col shadow-lg">
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#262a31]/40 border-b border-[#424754]/20">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold font-headline">Active Collaborators</h3>
                  <span className="text-xs font-mono text-emerald-400 font-semibold tabular-nums">
                    {collaborators.filter((c) => c.online).length + 11} Online
                  </span>
                </div>
                <div className="bg-[#262a31] rounded-lg px-3 py-1.5 flex items-center gap-2 ring-1 ring-[#424754]/30">
                  <span className="material-symbols-outlined text-sm text-[#c2c6d6]">search</span>
                  <input
                    type="text"
                    value={teamFilter}
                    onChange={(e) => setTeamFilter(e.target.value)}
                    placeholder="Filter team..."
                    className="bg-transparent border-none p-0 text-sm focus:ring-0 placeholder-[#8c909f] w-40 md:w-48 outline-none text-white"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#262a31]/30 border-b border-[#424754]/20">
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                        Team Member
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                        Assigned Role
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                        Status
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#424754]/15">
                    {filteredCollaborators.map((member) => (
                      <tr key={member.id} className="hover:bg-[#262a31]/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <AvatarImage
                                src={member.avatar || ASSETS.adminAvatar}
                                alt={member.name}
                                initials={member.name.slice(0, 2).toUpperCase()}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                              {member.online && (
                                <span className="absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#1c2026]" />
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-sm text-[#dfe2eb]">{member.name}</div>
                              <div className="text-xs text-[#c2c6d6]">{member.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={member.role}
                            onChange={(e) =>
                              onUpdateCollaboratorRole(
                                member.id,
                                e.target.value as CollaboratorRecord['role'],
                              )
                            }
                            aria-label={`Role for ${member.name}`}
                            className="bg-[#0a0e14] border-none ring-1 ring-[#424754]/30 hover:ring-[#adc6ff]/50 rounded-lg px-3 py-1.5 text-xs cursor-pointer outline-none text-white"
                          >
                            <option value="Owner">Owner</option>
                            <option value="Editor">Editor</option>
                            <option value="Reviewer">Reviewer</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`text-xs font-bold ${
                              member.online ? 'text-[#adc6ff]' : 'text-[#c2c6d6]'
                            }`}
                          >
                            {member.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onNavigate('settings', 'push_back')}
                              className="p-2 hover:bg-[#31353c] rounded-lg text-[#c2c6d6] hover:text-white transition-colors"
                              aria-label={`Configure ${member.name}`}
                            >
                              <span className="material-symbols-outlined text-lg">settings</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveCollaborator(member.id)}
                              className="p-2 hover:bg-[#ffb4ab]/10 hover:text-[#ffb4ab] rounded-lg text-[#c2c6d6] transition-colors"
                              aria-label={`Remove ${member.name}`}
                            >
                              <span className="material-symbols-outlined text-lg">delete_outline</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Security Audit Log */}
            <section className="bg-[#1c2026] rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold font-headline flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#ffb4ab]">security</span>
                  Security Audit Log
                </h3>
                <button
                  type="button"
                  onClick={handleExportLog}
                  className="text-xs text-[#adc6ff] font-bold hover:underline"
                >
                  Download CSV
                </button>
              </div>
              <div className="space-y-4">
                {auditEntries.map((entry, idx) => (
                  <div key={`${entry.time}-${idx}`} className="flex gap-4 relative">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-2.5 h-2.5 rounded-full mt-1 ${
                          entry.dot === 'primary'
                            ? 'bg-[#adc6ff]'
                            : entry.dot === 'tertiary'
                              ? 'bg-[#ffb786]'
                              : 'bg-[#8c909f]'
                        }`}
                      />
                      {idx < auditEntries.length - 1 && (
                        <div className="w-0.5 flex-1 bg-[#424754]/30 my-1" />
                      )}
                    </div>
                    <div className="pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-[#c2c6d6] tabular-nums">{entry.time}</span>
                        <span className="text-xs font-bold text-[#dfe2eb]">{entry.actor}</span>
                      </div>
                      <p className="text-sm text-[#c2c6d6]">{entry.summary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Quick Add Asset FAB */}
      <button
        type="button"
        onClick={() => onNavigate('creator-studio', 'slide_up')}
        aria-label="Quick Add Asset"
        className="fixed right-8 bottom-8 w-14 h-14 rounded-full bg-[#4d8eff] text-[#00285d] shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 group z-40"
      >
        <span className="material-symbols-outlined text-3xl">add</span>
        <span className="absolute right-full mr-4 bg-[#31353c] text-white px-3 py-1.5 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 pointer-events-none transition-all whitespace-nowrap shadow-xl">
          Quick Add Asset
        </span>
      </button>
    </ScholarShell>
  );
}

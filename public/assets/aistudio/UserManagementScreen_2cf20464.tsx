import { useMemo, useState } from 'react';
import { AuditLogItem, ScreenId, TransitionType, UserRecord } from '../types';
import { AdminShell } from '../components/layout/AdminShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface UserManagementScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  users: UserRecord[];
  onToggleSuspend: (id: string) => void;
  onChangeRole: (id: string, role: UserRecord['role']) => void;
  auditLogs: AuditLogItem[];
  onToggleIpLock: (id: string) => void;
}

export function UserManagementScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  users,
  onToggleSuspend,
  onChangeRole,
  auditLogs,
  onToggleIpLock,
}: UserManagementScreenProps) {
  const [planFilter, setPlanFilter] = useState<'All' | 'Premium' | 'Free'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [page, setPage] = useState(1);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return users.filter((u) => {
      const matchesPlan = planFilter === 'All' || u.plan === planFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q);
      return matchesPlan && matchesQuery;
    });
  }, [users, planFilter, searchQuery]);

  const suspendedCount = useMemo(
    () => 41 + users.filter((u) => u.status === 'Suspended').length,
    [users],
  );

  return (
    <AdminShell
      activeScreen="users"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="school"
      topBarSearchPlaceholder="Search learners, emails, or courses..."
      topBarSearchValue={searchQuery}
      onTopBarSearchChange={setSearchQuery}
      topBarTabs={[
        { label: 'Dashboard', target: 'dashboard', active: false },
        { label: 'Analytics', target: 'analytics', active: false },
      ]}
      adminName="Admin Alpha"
      adminRole="Super User"
      pipelineButtonStyle="dark"
    >
      <div className="flex flex-col xl:flex-row min-h-[calc(100vh-4rem)]">
        {/* User Table Canvas */}
        <section className="flex-1 p-6 lg:p-8 bg-[#181c22]">
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Header Actions & Filters */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h2 className="text-3xl font-extrabold font-headline text-white tracking-tight">
                  User Management
                </h2>
                <p className="text-[#c2c6d6] text-sm mt-1">
                  Manage all learners, track activity, and control access permissions.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-[#1c2026] rounded-xl p-1">
                {(['All', 'Premium', 'Free'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setPlanFilter(filter)}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                      planFilter === filter
                        ? 'bg-[#4d8eff] text-[#00285d]'
                        : 'text-[#c2c6d6] hover:text-white'
                    }`}
                  >
                    {filter === 'All' ? 'All Users' : filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-[#1c2026] p-6 rounded-xl border border-[#424754]/20">
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider mb-2">
                  Total Learners
                </p>
                <h3 className="text-2xl font-black text-white tabular-nums">12,482</h3>
                <div className="flex items-center gap-1 text-emerald-400 mt-2">
                  <span className="material-symbols-outlined text-xs">trending_up</span>
                  <span className="text-xs font-bold tabular-nums">12% growth</span>
                </div>
              </div>

              <div className="bg-[#1c2026] p-6 rounded-xl border border-[#424754]/20">
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider mb-2">
                  Active Now
                </p>
                <h3 className="text-2xl font-black text-white tabular-nums">1,204</h3>
                <div className="flex items-center gap-1 text-[#adc6ff] mt-2">
                  <span className="material-symbols-outlined text-xs">visibility</span>
                  <span className="text-xs font-bold">Live Traffic</span>
                </div>
              </div>

              <div className="bg-[#1c2026] p-6 rounded-xl border border-[#424754]/20">
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider mb-2">
                  Suspended
                </p>
                <h3 className="text-2xl font-black text-white tabular-nums">{suspendedCount}</h3>
                <div className="flex items-center gap-1 text-[#ffb4ab] mt-2">
                  <span className="material-symbols-outlined text-xs">gpp_maybe</span>
                  <span className="text-xs font-bold">Manual Review</span>
                </div>
              </div>

              <div className="bg-[#1c2026] p-6 rounded-xl border border-[#424754]/20">
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider mb-2">
                  Premium Conversion
                </p>
                <h3 className="text-2xl font-black text-white tabular-nums">18.4%</h3>
                <div className="flex items-center gap-1 text-[#ffb786] mt-2">
                  <span className="material-symbols-outlined text-xs">stars</span>
                  <span className="text-xs font-bold tabular-nums">Target: 20%</span>
                </div>
              </div>
            </div>

            {/* User Table */}
            <div className="bg-[#1c2026] rounded-xl overflow-hidden shadow-xl border border-[#424754]/20">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#262a31] border-b border-[#424754]/20">
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                        Learner
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                        Status
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                        Plan · Role
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#424754]/15">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-[#262a31]/50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <AvatarImage
                              src={user.avatar}
                              alt={user.name}
                              initials={user.initials}
                              className="w-10 h-10 rounded-full object-cover"
                              fallbackClassName={
                                user.initials === 'RM'
                                  ? 'bg-[#ffb786]/20 text-[#ffb786] font-black text-xs'
                                  : 'bg-[#31353c] text-[#adc6ff] font-black text-xs'
                              }
                            />
                            <div>
                              <p className="text-sm font-bold text-white leading-none">{user.name}</p>
                              <p className="text-xs text-[#c2c6d6] mt-1 font-mono tracking-tight">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              user.status === 'Active'
                                ? 'text-emerald-400'
                                : user.status === 'Suspended'
                                  ? 'text-[#ffb4ab]'
                                  : 'text-[#c2c6d6]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              {user.status === 'Active'
                                ? 'check_circle'
                                : user.status === 'Suspended'
                                  ? 'block'
                                  : 'schedule'}
                            </span>
                            {user.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs text-[#dfe2eb]">
                            <span
                              className={`font-bold ${
                                user.plan === 'Premium' ? 'text-[#adc6ff]' : 'text-[#c2c6d6]'
                              }`}
                            >
                              {user.plan}
                            </span>
                            <span className="text-[#8c909f] mx-1.5">·</span>
                            <span className="text-[#c2c6d6]">{user.role}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingUser(user)}
                              className="px-3 py-1.5 text-xs font-bold bg-[#404a59] text-[#dfe2eb] hover:bg-[#31353c] rounded-lg transition-colors whitespace-nowrap"
                            >
                              Edit Role
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleSuspend(user.id)}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                                user.status === 'Suspended'
                                  ? 'bg-emerald-900/80 text-emerald-100 hover:bg-emerald-800'
                                  : 'bg-[#93000a] text-[#ffdad6] hover:bg-red-900'
                              }`}
                            >
                              {user.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-[#262a31] px-6 py-4 flex items-center justify-between">
                <span className="text-xs text-[#c2c6d6] font-medium tabular-nums">
                  Showing {filteredUsers.length} of 12,482 learners
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1c2026] hover:bg-[#31353c] transition-colors"
                    aria-label="Previous page"
                  >
                    <span className="material-symbols-outlined text-sm">chevron_left</span>
                  </button>
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold text-xs tabular-nums transition-colors ${
                        page === n
                          ? 'bg-[#4d8eff] text-[#00285d]'
                          : 'bg-[#1c2026] hover:bg-[#31353c] text-[#dfe2eb]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(3, p + 1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#1c2026] hover:bg-[#31353c] transition-colors"
                    aria-label="Next page"
                  >
                    <span className="material-symbols-outlined text-sm">chevron_right</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Activity Audit Log Side Panel */}
        <aside className="w-full xl:w-80 bg-[#1c2026] border-t xl:border-t-0 xl:border-l border-[#424754]/20 flex flex-col">
          <div className="p-6 border-b border-[#424754]/20">
            <h3 className="text-lg font-bold font-headline text-white">Login Audit Log</h3>
            <p className="text-[11px] text-[#c2c6d6] font-semibold uppercase tracking-wider mt-1">
              Real-time security feed
            </p>
          </div>
          <div className="flex-1 p-6 space-y-6">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className={`relative pl-5 border-l border-[#424754]/40`}
              >
                <div
                  className={`absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full ${
                    log.outcome === 'Success'
                      ? 'bg-[#adc6ff]'
                      : log.outcome === 'Failed'
                        ? 'bg-[#ffb4ab]'
                        : 'bg-[#8c909f]'
                  }`}
                />
                <p
                  className={`text-[11px] font-bold uppercase ${
                    log.outcome === 'Success'
                      ? 'text-[#adc6ff]'
                      : log.outcome === 'Failed'
                        ? 'text-[#ffb4ab]'
                        : 'text-[#c2c6d6]'
                  }`}
                >
                  {log.timeAgo}
                </p>
                <p className="text-sm font-semibold text-white mt-1">{log.name}</p>
                <div className="flex items-center gap-2 text-xs text-[#c2c6d6] mt-1 font-mono">
                  <span className="material-symbols-outlined text-xs">
                    {log.device === 'iOS' ? 'smartphone' : log.device === 'Linux' ? 'public' : 'laptop_mac'}
                  </span>
                  <span>
                    {log.device} · {log.ip}
                  </span>
                </div>
                {log.outcome === 'Success' && (
                  <p className="mt-1.5 text-[11px] font-bold text-emerald-400">Success</p>
                )}
                {log.outcome === 'Failed' && (
                  <div className="mt-2 flex items-center gap-3 text-[11px]">
                    <span className="font-bold text-[#ffb4ab]">Failed ({log.failCount}x)</span>
                    <button
                      type="button"
                      onClick={() => onToggleIpLock(log.id)}
                      className="text-[#ffb4ab] font-semibold underline hover:text-white"
                    >
                      {log.ipLocked ? 'IP Locked' : 'Lock IP'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="p-6 bg-[#262a31]/50 border-t border-[#424754]/20">
            <button
              type="button"
              onClick={() => onNavigate('permissions', 'push')}
              className="w-full py-2.5 bg-[#1c2026] text-white text-xs font-bold rounded-lg hover:bg-[#31353c] transition-all border border-[#424754]/30"
            >
              View Full History
            </button>
          </div>
        </aside>
      </div>

      {/* Edit Role Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1c2026] border border-[#424754]/40 rounded-xl max-w-sm w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-headline font-bold text-white">Edit Learner Role</h4>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-[#c2c6d6] hover:text-white"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-sm text-[#c2c6d6]">
              Update role permissions for <span className="text-white font-semibold">{editingUser.name}</span>.
            </p>
            <div className="space-y-2">
              {(['Learner', 'Researcher', 'Moderator'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    onChangeRole(editingUser.id, role);
                    setEditingUser(null);
                  }}
                  className={`w-full px-4 py-3 rounded-lg text-left text-sm font-semibold flex items-center justify-between border transition-colors ${
                    editingUser.role === role
                      ? 'bg-[#4d8eff]/15 border-[#adc6ff] text-[#adc6ff]'
                      : 'bg-[#262a31] border-transparent text-white hover:bg-[#31353c]'
                  }`}
                >
                  <span>{role}</span>
                  {editingUser.role === role && (
                    <span className="material-symbols-outlined text-base">check</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import {
  ADMIN_SCREEN_REQUIRED_PERMISSION,
  AdminPanelScreen,
  AdminRoleId,
  TaskPriority,
  TaskStatus,
} from '../../types/adminRbac';
import { AdminPanelShell } from '../AdminPanelShell';

const MODULE_OPTIONS: { id: AdminPanelScreen; label: string }[] = [
  { id: 'admin-panel', label: 'Platform Governance Overview' },
  { id: 'admin-users', label: 'User Management' },
  { id: 'admin-scholars', label: 'Scholar Verification' },
  { id: 'admin-content', label: 'Content Governance' },
  { id: 'admin-bulk-upload', label: 'Bulk Ingestion' },
  { id: 'admin-payments', label: 'Payments & Ledger' },
  { id: 'admin-analytics', label: 'Platform Analytics' },
  { id: 'admin-communications', label: 'Broadcast Center' },
  { id: 'admin-settings', label: 'System Settings' },
  { id: 'tasks', label: 'Operations Queue' },
  { id: 'permissions', label: 'RBAC & Access' },
  { id: 'analytics', label: 'Scholar Analytics' },
  { id: 'creator-studio', label: 'Content Studio' },
  { id: 'repository', label: 'Research Vault' },
  { id: 'revenue', label: 'Revenue & Monetization' },
  { id: 'wallet', label: 'Wallet & Payouts' },
];

const MODULE_LABELS: Record<AdminPanelScreen, string> = Object.fromEntries(
  MODULE_OPTIONS.map((m) => [m.id, m.label])
) as Record<AdminPanelScreen, string>;

const ROLE_OPTIONS: AdminRoleId[] = [
  'Super Admin',
  'Admin',
  'Editor',
  'Reviewer',
  'Finance Manager',
];

const PRIORITY_OPTIONS: TaskPriority[] = ['Urgent', 'High', 'Normal', 'Low'];
const STATUS_OPTIONS: TaskStatus[] = ['To Do', 'In Progress', 'In Review', 'Completed'];

export const TaskDelegationScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    rbac,
    hasPermission,
    refreshRbac,
    createDelegatedTask,
    updateDelegatedTask,
    deleteDelegatedTask,
  } = useAdminAuth();

  const [scopeFilter, setScopeFilter] = useState<'all' | 'mine'>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [roleFilter, setRoleFilter] = useState<'All' | AdminRoleId>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Delegation form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetModule, setTargetModule] = useState<AdminPanelScreen>('creator-studio');
  const [assigneeSelection, setAssigneeSelection] = useState<string>('role:Editor');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [dueDate, setDueDate] = useState<string>(() =>
    new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10)
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [editingNoteTaskId, setEditingNoteTaskId] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (session && !rbac) {
      void refreshRbac();
    }
  }, [session, rbac, refreshRbac]);

  const tasks = rbac?.tasks ?? [];
  const accounts = rbac?.accounts ?? [];
  const roles = rbac?.roles ?? [];

  const canDelegate = hasPermission('tasks:delegate');

  // Check if the selected role/staff member has permission for the selected target module
  const resolvedDelegateRole = useMemo<AdminRoleId>(() => {
    if (assigneeSelection.startsWith('account:')) {
      const id = assigneeSelection.slice('account:'.length);
      return accounts.find((a) => a.id === id)?.role ?? 'Editor';
    }
    return (assigneeSelection.slice('role:'.length) as AdminRoleId) || 'Editor';
  }, [assigneeSelection, accounts]);

  const targetModulePermissionWarning = useMemo(() => {
    const requiredPerm = ADMIN_SCREEN_REQUIRED_PERMISSION[targetModule];
    const roleDef = roles.find((r) => r.id === resolvedDelegateRole);
    if (!roleDef) return null;
    if (roleDef.permissions.includes(requiredPerm)) return null;
    return `${resolvedDelegateRole} currently lacks "${requiredPerm}" for ${MODULE_LABELS[targetModule]}. Update permissions in RBAC & Access or choose another role.`;
  }, [targetModule, roles, resolvedDelegateRole]);

  const metrics = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const inReview = tasks.filter((t) => t.status === 'In Review').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    return { total, inProgress, inReview, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (scopeFilter === 'mine' && session) {
        const matchesUser =
          task.assigneeAccountId === session.id || task.assigneeRole === session.role;
        if (!matchesUser) return false;
      }
      if (statusFilter !== 'All' && task.status !== statusFilter) return false;
      if (roleFilter !== 'All' && task.assigneeRole !== roleFilter) return false;
      if (q) {
        const haystack =
          `${task.title} ${task.description} ${task.assigneeName} ${task.assigneeRole} ${MODULE_LABELS[task.module]}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, scopeFilter, statusFilter, roleFilter, searchQuery, session]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDelegate) {
      showToast('Your role does not have Task Delegation permission.', 'warning');
      return;
    }
    if (title.trim().length < 3) {
      showToast('Enter a clear task title (at least 3 characters).', 'warning');
      return;
    }

    const isAccount = assigneeSelection.startsWith('account:');
    const assigneeAccountId = isAccount ? assigneeSelection.slice('account:'.length) : null;
    const assigneeRole = isAccount
      ? undefined
      : (assigneeSelection.slice('role:'.length) as AdminRoleId);

    setBusyId('create');
    const result = await createDelegatedTask({
      title: title.trim(),
      description: description.trim(),
      module: targetModule,
      assigneeAccountId,
      assigneeRole,
      priority,
      dueDate,
    });
    setBusyId(null);

    if (!result.ok) {
      showToast(result.error || 'Could not delegate operational task.', 'warning');
      return;
    }

    setTitle('');
    setDescription('');
    showToast('Operational task delegated and logged in audit trail.', 'success');
  };

  const handleStatusChange = async (taskId: string, nextStatus: TaskStatus) => {
    setBusyId(`status-${taskId}`);
    const result = await updateDelegatedTask(taskId, { status: nextStatus });
    setBusyId(null);
    if (!result.ok) {
      showToast(result.error || 'Unable to update task status.', 'warning');
      return;
    }
    showToast(`Task moved to ${nextStatus}.`, 'success');
  };

  const handleReassign = async (taskId: string, selection: string) => {
    const isAccount = selection.startsWith('account:');
    const payload = isAccount
      ? { assigneeAccountId: selection.slice('account:'.length) }
      : { assigneeAccountId: null, assigneeRole: selection.slice('role:'.length) as AdminRoleId };

    setBusyId(`assign-${taskId}`);
    const result = await updateDelegatedTask(taskId, payload);
    setBusyId(null);
    if (!result.ok) {
      showToast(result.error || 'Unable to reassign task.', 'warning');
      return;
    }
    showToast('Task reassigned.', 'success');
  };

  const handleSaveNote = async (taskId: string) => {
    setBusyId(`note-${taskId}`);
    const result = await updateDelegatedTask(taskId, {
      handoffNote: noteDrafts[taskId] ?? '',
    });
    setBusyId(null);
    if (!result.ok) {
      showToast(result.error || 'Unable to save handoff note.', 'warning');
      return;
    }
    setEditingNoteTaskId(null);
    showToast('Handoff note updated.', 'success');
  };

  const handleDeleteTask = async (taskId: string) => {
    setBusyId(`del-${taskId}`);
    const result = await deleteDelegatedTask(taskId);
    setBusyId(null);
    if (!result.ok) {
      showToast(result.error || 'Unable to remove task.', 'warning');
      return;
    }
    showToast('Delegated task removed.', 'info');
  };

  const priorityTone = (p: TaskPriority) => {
    switch (p) {
      case 'Urgent':
        return 'text-error font-bold';
      case 'High':
        return 'text-tertiary font-bold';
      case 'Normal':
        return 'text-primary font-semibold';
      default:
        return 'text-on-surface-variant font-medium';
    }
  };

  const statusTone = (s: TaskStatus) => {
    switch (s) {
      case 'Completed':
        return 'text-emerald-400';
      case 'In Review':
        return 'text-tertiary';
      case 'In Progress':
        return 'text-primary';
      default:
        return 'text-on-surface-variant';
    }
  };

  return (
    <AdminPanelShell
      activeScreen="tasks"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Operations & RBAC"
      sidebarIcon="admin_panel_settings"
      topSearchPlaceholder="Search delegated tasks..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Operations / Task Delegation
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Operational Task Delegation
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Assign launch workflows by RBAC role or team member and track completion across admin modules.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {hasPermission('users:manage') && (
            <button
              type="button"
              onClick={() => navigate('permissions', { transition: 'none' })}
              className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors whitespace-nowrap"
            >
              Manage Roles
            </button>
          )}
          {canDelegate && (
            <button
              type="button"
              onClick={() => titleInputRef.current?.focus()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">add_task</span>
              <span>New Task</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 sm:p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-medium text-on-surface-variant">Total Active Queue</p>
          <p className="mt-2 font-headline text-2xl font-extrabold text-on-surface tabular-nums">
            {metrics.total}
          </p>
        </div>
        <div className="p-4 sm:p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-medium text-on-surface-variant">In Progress</p>
          <p className="mt-2 font-headline text-2xl font-extrabold text-primary tabular-nums">
            {metrics.inProgress}
          </p>
        </div>
        <div className="p-4 sm:p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-medium text-on-surface-variant">Awaiting Review</p>
          <p className="mt-2 font-headline text-2xl font-extrabold text-tertiary tabular-nums">
            {metrics.inReview}
          </p>
        </div>
        <div className="p-4 sm:p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
          <p className="text-xs font-medium text-on-surface-variant">Completed</p>
          <p className="mt-2 font-headline text-2xl font-extrabold text-emerald-400 tabular-nums">
            {metrics.completed}
          </p>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Delegate Task Form (for delegators) or Role Summary (for contributors) */}
        <div className="xl:col-span-4 space-y-6">
          {canDelegate ? (
            <form
              onSubmit={handleCreateTask}
              className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4"
            >
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Delegate Operational Task
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Assign work directly to a staff account or to a role queue.
                </p>
              </div>

              <div>
                <label
                  htmlFor="task-title-input"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Task Title
                </label>
                <input
                  id="task-title-input"
                  ref={titleInputRef}
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Review Episode 424 manuscript captions"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="task-brief-input"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Operational Brief
                </label>
                <textarea
                  id="task-brief-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Include acceptance criteria, assets to inspect, or launch deadline notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="task-module-select"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Target Admin Module
                </label>
                <select
                  id="task-module-select"
                  value={targetModule}
                  onChange={(e) => setTargetModule(e.target.value as AdminPanelScreen)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-medium text-on-surface focus:outline-none focus:border-primary"
                >
                  {MODULE_OPTIONS.map((mod) => (
                    <option key={mod.id} value={mod.id}>
                      {mod.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="task-assignee-select"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Delegate To (Staff Member or Role Queue)
                </label>
                <select
                  id="task-assignee-select"
                  value={assigneeSelection}
                  onChange={(e) => setAssigneeSelection(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-medium text-on-surface focus:outline-none focus:border-primary"
                >
                  <optgroup label="Role Queues">
                    {ROLE_OPTIONS.map((r) => (
                      <option key={`role:${r}`} value={`role:${r}`}>
                        {r} Queue (Any {r})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Provisioned Staff">
                    {accounts.map((acct) => (
                      <option key={`account:${acct.id}`} value={`account:${acct.id}`}>
                        {acct.name} — {acct.role}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {targetModulePermissionWarning && (
                <div className="p-3 rounded-xl bg-tertiary/10 border border-tertiary/30 text-xs text-tertiary leading-relaxed">
                  {targetModulePermissionWarning}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="task-priority-select"
                    className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-medium text-on-surface focus:outline-none focus:border-primary"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-due-input"
                    className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                  >
                    Due Date
                  </label>
                  <input
                    id="task-due-input"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface font-mono tabular-nums focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busyId === 'create'}
                className="w-full py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 disabled:opacity-55 transition-all"
              >
                {busyId === 'create' ? 'Delegating...' : 'Delegate Task'}
              </button>
            </form>
          ) : (
            <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-3">
              <h2 className="font-headline font-bold text-base text-on-surface">
                Assigned Operations Scope
              </h2>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Signed in as <strong className="text-on-surface">{session?.name}</strong> (
                {session?.role}). You see tasks assigned directly to you or your role queue, and you
                can update task progress and leave handoff notes.
              </p>
              <p className="text-xs text-on-surface-variant">
                Creating or reassigning tasks requires the{' '}
                <strong className="text-on-surface">Delegate &amp; Assign Tasks</strong> role
                permission.
              </p>
            </section>
          )}
        </div>

        {/* Right Column: Filter Toolbar + Operational Task Queue */}
        <div className="xl:col-span-8 rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
          {/* Segmented Filters */}
          <div className="p-4 sm:p-5 border-b border-outline-variant/15 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setScopeFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    scopeFilter === 'all'
                      ? 'bg-surface-container-high text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  All Visible
                </button>
                <button
                  type="button"
                  onClick={() => setScopeFilter('mine')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    scopeFilter === 'mine'
                      ? 'bg-surface-container-high text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Assigned to Me
                </button>
              </div>

              <div className="flex items-center gap-2">
                {canDelegate && (
                  <select
                    aria-label="Filter by RBAC role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as 'All' | AdminRoleId)}
                    className="px-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="All">All Roles</option>
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter tasks..."
                  className="w-44 sm:w-52 px-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', ...STATUS_OPTIONS] as const).map((st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-primary/15 text-primary'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Task Rows */}
          {filteredTasks.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="font-headline font-bold text-sm text-on-surface">
                No operational tasks match the current filter
              </p>
              <p className="text-xs text-on-surface-variant">
                Adjust your status or role filters, or delegate a new task to kick off operations.
              </p>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('all');
                  setStatusFilter('All');
                  setRoleFilter('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/15">
              {filteredTasks.map((task) => {
                const currentAssignValue = task.assigneeAccountId
                  ? `account:${task.assigneeAccountId}`
                  : `role:${task.assigneeRole}`;
                const isEditingNote = editingNoteTaskId === task.id;
                const modulePerm = ADMIN_SCREEN_REQUIRED_PERMISSION[task.module];
                const callerCanOpenModule = hasPermission(modulePerm);

                return (
                  <article
                    key={task.id}
                    className="p-5 hover:bg-surface-container-high/35 transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-headline font-bold text-sm sm:text-base text-on-surface">
                          {task.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-on-surface-variant tabular-nums">
                          <span className={priorityTone(task.priority)}>{task.priority}</span>
                          <span aria-hidden="true">·</span>
                          <span>{MODULE_LABELS[task.module]}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {task.assigneeName} ({task.assigneeRole})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">Due {task.dueDate}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          disabled={busyId === `status-${task.id}`}
                          onChange={(e) =>
                            void handleStatusChange(task.id, e.target.value as TaskStatus)
                          }
                          className={`px-2.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-xs font-bold focus:outline-none focus:border-primary cursor-pointer ${statusTone(task.status)}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st} className="text-on-surface">
                              {st}
                            </option>
                          ))}
                        </select>

                        {canDelegate && (
                          <button
                            type="button"
                            disabled={busyId === `del-${task.id}`}
                            onClick={() => void handleDeleteTask(task.id)}
                            aria-label={`Remove task ${task.title}`}
                            title="Remove task"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                          >
                            <span className="material-symbols-outlined text-lg">delete</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {task.description && (
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    {/* Handoff Note */}
                    {isEditingNote ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={noteDrafts[task.id] ?? task.handoffNote ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                          }
                          placeholder="Add progress update or handoff note..."
                          className="flex-1 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-xs text-on-surface focus:outline-none focus:border-primary"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === `note-${task.id}`}
                            onClick={() => void handleSaveNote(task.id)}
                            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteTaskId(null)}
                            className="px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface-variant"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : task.handoffNote ? (
                      <p className="text-xs text-on-surface-variant">
                        <span className="font-semibold text-on-surface">Handoff note:</span>{' '}
                        {task.handoffNote}
                      </p>
                    ) : null}

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {task.module !== 'tasks' && (
                          <button
                            type="button"
                            disabled={!callerCanOpenModule}
                            onClick={() => navigate(task.module, { transition: 'none' })}
                            className="text-primary font-semibold hover:underline disabled:opacity-45 disabled:no-underline disabled:cursor-not-allowed inline-flex items-center gap-1"
                          >
                            <span>Open {MODULE_LABELS[task.module]}</span>
                            <span className="material-symbols-outlined text-sm">
                              arrow_forward
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [task.id]: task.handoffNote ?? '',
                            }));
                            setEditingNoteTaskId(isEditingNote ? null : task.id);
                          }}
                          className="text-on-surface-variant hover:text-on-surface font-medium"
                        >
                          {task.handoffNote ? 'Edit Handoff Note' : 'Add Handoff Note'}
                        </button>
                      </div>

                      {canDelegate && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-on-surface-variant">Assignee:</span>
                          <select
                            aria-label={`Reassign ${task.title}`}
                            value={currentAssignValue}
                            disabled={busyId === `assign-${task.id}`}
                            onChange={(e) => void handleReassign(task.id, e.target.value)}
                            className="px-2.5 py-1 rounded-lg bg-surface-container-high border border-outline-variant/25 text-xs font-medium text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                          >
                            <optgroup label="Role Queues">
                              {ROLE_OPTIONS.map((r) => (
                                <option key={`role:${r}`} value={`role:${r}`}>
                                  {r} Queue
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Provisioned Staff">
                              {accounts.map((acct) => (
                                <option key={`account:${acct.id}`} value={`account:${acct.id}`}>
                                  {acct.name} ({acct.role})
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminPanelShell>
  );
};

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AdminAuthStatus,
  AdminPanelScreen,
  AdminPermission,
  AdminRbacSnapshot,
  AdminRoleId,
  AdminSessionUser,
  GovernanceContentItem,
  GovernanceSnapshot,
  PlatformLearner,
  PlatformSystemConfig,
  ResourcePolicyVisibility,
  TaskPriority,
  TaskStatus,
} from '../types/adminRbac';

interface MutationResult {
  ok: boolean;
  error?: string;
}

export interface AuditLogExportParams {
  scope: 'filtered' | 'all';
  role?: string;
  actionType?: string;
  severity?: string;
  category?: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  elevatedOnly?: boolean;
  search?: string;
}

export interface AuditLogExportResult {
  ok: boolean;
  csv?: string;
  filename?: string;
  exportedCount?: number;
  error?: string;
}

interface AdminAuthContextValue {
  status: AdminAuthStatus | null;
  statusLoading: boolean;
  submitting: boolean;
  session: AdminSessionUser | null;
  rbac: AdminRbacSnapshot | null;
  governance: GovernanceSnapshot | null;
  authError: string | null;
  clearAuthError: () => void;
  hasPermission: (permission: AdminPermission) => boolean;
  refreshStatus: () => Promise<void>;
  refreshRbac: () => Promise<void>;
  refreshGovernance: () => Promise<void>;
  bootstrapAdmin: (payload: { name: string; email: string; password: string }) => Promise<boolean>;
  loginAdmin: (payload: { email: string; password: string }) => Promise<boolean>;
  logoutAdmin: () => Promise<void>;
  createAdminUser: (payload: {
    name: string;
    email: string;
    role: AdminRoleId;
    password?: string;
  }) => Promise<MutationResult>;
  updateAdminUserRole: (id: string, role: AdminRoleId) => Promise<MutationResult>;
  revokeAdminUser: (id: string) => Promise<MutationResult>;
  updateRolePermissions: (roleId: AdminRoleId, permissions: AdminPermission[]) => Promise<MutationResult>;
  updateAdminPolicy: (id: string, visibility: ResourcePolicyVisibility) => Promise<MutationResult>;
  createDelegatedTask: (payload: {
    title: string;
    description: string;
    module: AdminPanelScreen;
    assigneeAccountId?: string | null;
    assigneeRole?: AdminRoleId;
    priority: TaskPriority;
    dueDate: string;
  }) => Promise<MutationResult>;
  updateDelegatedTask: (
    id: string,
    payload: {
      status?: TaskStatus;
      handoffNote?: string;
      priority?: TaskPriority;
      assigneeAccountId?: string | null;
      assigneeRole?: AdminRoleId;
    }
  ) => Promise<MutationResult>;
  deleteDelegatedTask: (id: string) => Promise<MutationResult>;
  // Platform Governance mutations (server-authenticated & RBAC-checked)
  resolveApproval: (id: string, decision: 'approved' | 'rejected') => Promise<MutationResult>;
  updatePlatformLearner: (
    id: string,
    patch: { role?: PlatformLearner['role']; status?: PlatformLearner['status'] }
  ) => Promise<MutationResult>;
  toggleLoginAuditIpLock: (id: string) => Promise<MutationResult>;
  approveGovernanceScholar: (id: string) => Promise<MutationResult>;
  moderateGovernanceContent: (
    id: string,
    status: GovernanceContentItem['status']
  ) => Promise<MutationResult>;
  deleteGovernanceContent: (id: string) => Promise<MutationResult>;
  publishBulkBatch: (
    files: { fileName: string; type: string; targetField: string }[]
  ) => Promise<MutationResult>;
  recordPiiAudit: (revealed: boolean) => Promise<void>;
  publishBroadcast: (payload: {
    title: string;
    body: string;
    audience: 'Global' | 'Scholars' | 'Subscribers';
    channel: 'in-app' | 'email';
    deliveredText: string;
  }) => Promise<MutationResult>;
  savePlatformSystemConfig: (patch: Partial<PlatformSystemConfig>) => Promise<MutationResult>;
  rotateGatewayKey: () => Promise<MutationResult>;
  exportAdminAuditLogCsv: (params: AuditLogExportParams) => Promise<AuditLogExportResult>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    const data = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Session token is held strictly in JS memory (never localStorage or sessionStorage).
  const tokenRef = useRef<string | null>(null);

  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [session, setSession] = useState<AdminSessionUser | null>(null);
  const [rbac, setRbac] = useState<AdminRbacSnapshot | null>(null);
  const [governance, setGovernance] = useState<GovernanceSnapshot | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const clearSessionState = useCallback((message?: string) => {
    tokenRef.current = null;
    setSession(null);
    setRbac(null);
    setGovernance(null);
    if (message) {
      setAuthError(message);
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Unable to reach Okkhor Admin authentication service.');
      }
      const data = (await res.json()) as AdminAuthStatus;
      setStatus(data);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to reach Okkhor Admin authentication service.'
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const authorizedFetch = useCallback(
    async (input: string, init: RequestInit = {}): Promise<Response> => {
      const token = tokenRef.current;
      const headers = new Headers(init.headers);
      headers.set('Accept', 'application/json');
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401 && token) {
        clearSessionState('Your admin session expired or was revoked. Please sign in again.');
      }
      return res;
    },
    [clearSessionState]
  );

  const refreshGovernance = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const res = await authorizedFetch('/api/admin/governance');
      if (res.ok) {
        const data = await parseJsonSafe(res);
        if (data.governance) {
          setGovernance(data.governance as GovernanceSnapshot);
        }
      }
    } catch {
      // Preserve current state on transient failure
    }
  }, [authorizedFetch]);

  const refreshRbac = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const [meRes, rbacRes, govRes] = await Promise.all([
        authorizedFetch('/api/admin/me'),
        authorizedFetch('/api/admin/rbac'),
        authorizedFetch('/api/admin/governance'),
      ]);
      if (meRes.ok) {
        const meData = await parseJsonSafe(meRes);
        if (meData.session) {
          setSession(meData.session as AdminSessionUser);
        }
      }
      if (rbacRes.ok) {
        const rbacData = (await rbacRes.json()) as AdminRbacSnapshot;
        setRbac(rbacData);
      }
      if (govRes.ok) {
        const govData = await parseJsonSafe(govRes);
        if (govData.governance) {
          setGovernance(govData.governance as GovernanceSnapshot);
        }
      }
    } catch {
      // Preserve current state on transient network failure
    }
  }, [authorizedFetch]);

  const bootstrapAdmin = useCallback(
    async (payload: { name: string; email: string; password: string }): Promise<boolean> => {
      setSubmitting(true);
      setAuthError(null);
      try {
        const res = await fetch('/api/admin/bootstrap', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          setAuthError(
            typeof data.error === 'string'
              ? data.error
              : 'Could not initialize primary admin credentials.'
          );
          if (res.status === 409) {
            void refreshStatus();
          }
          return false;
        }
        tokenRef.current = typeof data.token === 'string' ? data.token : null;
        setSession((data.session as AdminSessionUser) ?? null);
        setRbac((data.rbac as AdminRbacSnapshot) ?? null);
        setStatus({ configured: true, needsBootstrap: false, envConfigured: false });
        void refreshGovernance();
        return true;
      } catch {
        setAuthError('Network error while initializing primary admin credentials.');
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [refreshStatus, refreshGovernance]
  );

  const loginAdmin = useCallback(
    async (payload: { email: string; password: string }): Promise<boolean> => {
      setSubmitting(true);
      setAuthError(null);
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          setAuthError(
            typeof data.error === 'string' ? data.error : 'Invalid admin email or password.'
          );
          return false;
        }
        tokenRef.current = typeof data.token === 'string' ? data.token : null;
        setSession((data.session as AdminSessionUser) ?? null);
        setRbac((data.rbac as AdminRbacSnapshot) ?? null);
        void refreshGovernance();
        return true;
      } catch {
        setAuthError('Unable to sign in right now. Please try again.');
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [refreshGovernance]
  );

  const logoutAdmin = useCallback(async () => {
    try {
      if (tokenRef.current) {
        await authorizedFetch('/api/admin/logout', { method: 'POST' });
      }
    } catch {
      // Clear local session regardless of server response
    } finally {
      clearSessionState();
    }
  }, [authorizedFetch, clearSessionState]);

  const applyServerSnapshots = useCallback((data: Record<string, unknown>) => {
    if (data.session) setSession(data.session as AdminSessionUser);
    if (data.rbac) setRbac(data.rbac as AdminRbacSnapshot);
    if (data.governance) setGovernance(data.governance as GovernanceSnapshot);
  }, []);

  const runMutation = useCallback(
    async (
      url: string,
      method: 'POST' | 'PATCH' | 'DELETE',
      body?: unknown,
      fallbackError = 'Request failed.'
    ): Promise<MutationResult> => {
      try {
        const res = await authorizedFetch(url, {
          method,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          return {
            ok: false,
            error: typeof data.error === 'string' ? data.error : fallbackError,
          };
        }
        applyServerSnapshots(data);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating server state.' };
      }
    },
    [authorizedFetch, applyServerSnapshots]
  );

  const createAdminUser = useCallback(
    (payload: { name: string; email: string; role: AdminRoleId; password?: string }) =>
      runMutation('/api/admin/users', 'POST', payload, 'Failed to create staff account.'),
    [runMutation]
  );

  const updateAdminUserRole = useCallback(
    (id: string, role: AdminRoleId) =>
      runMutation(
        `/api/admin/users/${encodeURIComponent(id)}/role`,
        'PATCH',
        { role },
        'Failed to update account role.'
      ),
    [runMutation]
  );

  const revokeAdminUser = useCallback(
    (id: string) =>
      runMutation(
        `/api/admin/users/${encodeURIComponent(id)}`,
        'DELETE',
        undefined,
        'Failed to revoke account access.'
      ),
    [runMutation]
  );

  const updateRolePermissions = useCallback(
    (roleId: AdminRoleId, permissions: AdminPermission[]) =>
      runMutation(
        `/api/admin/roles/${encodeURIComponent(roleId)}/permissions`,
        'PATCH',
        { permissions },
        'Failed to update role permissions.'
      ),
    [runMutation]
  );

  const updateAdminPolicy = useCallback(
    (id: string, visibility: ResourcePolicyVisibility) =>
      runMutation(
        `/api/admin/policies/${encodeURIComponent(id)}`,
        'PATCH',
        { visibility },
        'Failed to update policy.'
      ),
    [runMutation]
  );

  const createDelegatedTask = useCallback(
    (payload: {
      title: string;
      description: string;
      module: AdminPanelScreen;
      assigneeAccountId?: string | null;
      assigneeRole?: AdminRoleId;
      priority: TaskPriority;
      dueDate: string;
    }) => runMutation('/api/admin/tasks', 'POST', payload, 'Failed to delegate task.'),
    [runMutation]
  );

  const updateDelegatedTask = useCallback(
    (
      id: string,
      payload: {
        status?: TaskStatus;
        handoffNote?: string;
        priority?: TaskPriority;
        assigneeAccountId?: string | null;
        assigneeRole?: AdminRoleId;
      }
    ) =>
      runMutation(
        `/api/admin/tasks/${encodeURIComponent(id)}`,
        'PATCH',
        payload,
        'Failed to update task.'
      ),
    [runMutation]
  );

  const deleteDelegatedTask = useCallback(
    (id: string) =>
      runMutation(
        `/api/admin/tasks/${encodeURIComponent(id)}`,
        'DELETE',
        undefined,
        'Failed to remove task.'
      ),
    [runMutation]
  );

  const resolveApproval = useCallback(
    (id: string, decision: 'approved' | 'rejected') =>
      runMutation(
        `/api/admin/governance/approvals/${encodeURIComponent(id)}`,
        'PATCH',
        { decision },
        'Failed to resolve approval.'
      ),
    [runMutation]
  );

  const updatePlatformLearner = useCallback(
    (id: string, patch: { role?: PlatformLearner['role']; status?: PlatformLearner['status'] }) =>
      runMutation(
        `/api/admin/governance/learners/${encodeURIComponent(id)}`,
        'PATCH',
        patch,
        'Failed to update learner account.'
      ),
    [runMutation]
  );

  const toggleLoginAuditIpLock = useCallback(
    (id: string) =>
      runMutation(
        `/api/admin/governance/login-audits/${encodeURIComponent(id)}/lock`,
        'PATCH',
        {},
        'Failed to toggle IP lock.'
      ),
    [runMutation]
  );

  const approveGovernanceScholar = useCallback(
    (id: string) =>
      runMutation(
        `/api/admin/governance/scholars/${encodeURIComponent(id)}/approve`,
        'PATCH',
        {},
        'Failed to verify scholar.'
      ),
    [runMutation]
  );

  const moderateGovernanceContent = useCallback(
    (id: string, statusVal: GovernanceContentItem['status']) =>
      runMutation(
        `/api/admin/governance/content/${encodeURIComponent(id)}`,
        'PATCH',
        { status: statusVal },
        'Failed to update content status.'
      ),
    [runMutation]
  );

  const deleteGovernanceContent = useCallback(
    (id: string) =>
      runMutation(
        `/api/admin/governance/content/${encodeURIComponent(id)}`,
        'DELETE',
        undefined,
        'Failed to remove content asset.'
      ),
    [runMutation]
  );

  const publishBulkBatch = useCallback(
    (files: { fileName: string; type: string; targetField: string }[]) =>
      runMutation(
        '/api/admin/governance/bulk-publish',
        'POST',
        { files },
        'Failed to publish ingestion batch.'
      ),
    [runMutation]
  );

  const recordPiiAudit = useCallback(
    async (revealed: boolean) => {
      await runMutation('/api/admin/governance/payments/pii-audit', 'POST', { revealed });
    },
    [runMutation]
  );

  const publishBroadcast = useCallback(
    (payload: {
      title: string;
      body: string;
      audience: 'Global' | 'Scholars' | 'Subscribers';
      channel: 'in-app' | 'email';
      deliveredText: string;
    }) =>
      runMutation(
        '/api/admin/governance/broadcasts',
        'POST',
        payload,
        'Failed to publish announcement.'
      ),
    [runMutation]
  );

  const savePlatformSystemConfig = useCallback(
    (patch: Partial<PlatformSystemConfig>) =>
      runMutation(
        '/api/admin/governance/settings',
        'PATCH',
        patch,
        'Failed to save system settings.'
      ),
    [runMutation]
  );

  const rotateGatewayKey = useCallback(
    () =>
      runMutation(
        '/api/admin/governance/settings/rotate-key',
        'POST',
        {},
        'Failed to rotate gateway credential.'
      ),
    [runMutation]
  );

  const exportAdminAuditLogCsv = useCallback(
    async (params: AuditLogExportParams): Promise<AuditLogExportResult> => {
      try {
        const res = await authorizedFetch('/api/admin/audit-logs/export', {
          method: 'POST',
          body: JSON.stringify(params),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          return {
            ok: false,
            error:
              typeof data.error === 'string'
                ? data.error
                : 'Failed to export audit log CSV.',
          };
        }
        applyServerSnapshots(data);
        return {
          ok: true,
          csv: typeof data.csv === 'string' ? data.csv : '',
          filename: typeof data.filename === 'string' ? data.filename : 'okkhor-admin-audit-log.csv',
          exportedCount: typeof data.exportedCount === 'number' ? data.exportedCount : 0,
        };
      } catch {
        return { ok: false, error: 'Network error while exporting audit logs.' };
      }
    },
    [authorizedFetch, applyServerSnapshots]
  );

  const hasPermission = useCallback(
    (permission: AdminPermission): boolean => {
      return Boolean(session?.permissions.includes(permission));
    },
    [session]
  );

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      status,
      statusLoading,
      submitting,
      session,
      rbac,
      governance,
      authError,
      clearAuthError,
      hasPermission,
      refreshStatus,
      refreshRbac,
      refreshGovernance,
      bootstrapAdmin,
      loginAdmin,
      logoutAdmin,
      createAdminUser,
      updateAdminUserRole,
      revokeAdminUser,
      updateRolePermissions,
      updateAdminPolicy,
      createDelegatedTask,
      updateDelegatedTask,
      deleteDelegatedTask,
      resolveApproval,
      updatePlatformLearner,
      toggleLoginAuditIpLock,
      approveGovernanceScholar,
      moderateGovernanceContent,
      deleteGovernanceContent,
      publishBulkBatch,
      recordPiiAudit,
      publishBroadcast,
      savePlatformSystemConfig,
      rotateGatewayKey,
      exportAdminAuditLogCsv,
    }),
    [
      status,
      statusLoading,
      submitting,
      session,
      rbac,
      governance,
      authError,
      clearAuthError,
      hasPermission,
      refreshStatus,
      refreshRbac,
      refreshGovernance,
      bootstrapAdmin,
      loginAdmin,
      logoutAdmin,
      createAdminUser,
      updateAdminUserRole,
      revokeAdminUser,
      updateRolePermissions,
      updateAdminPolicy,
      createDelegatedTask,
      updateDelegatedTask,
      deleteDelegatedTask,
      resolveApproval,
      updatePlatformLearner,
      toggleLoginAuditIpLock,
      approveGovernanceScholar,
      moderateGovernanceContent,
      deleteGovernanceContent,
      publishBulkBatch,
      recordPiiAudit,
      publishBroadcast,
      savePlatformSystemConfig,
      rotateGatewayKey,
      exportAdminAuditLogCsv,
    ]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}

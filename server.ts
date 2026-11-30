import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { GovernanceStore } from './src/server/governanceStore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AdminRoleId = 'Super Admin' | 'Admin' | 'Editor' | 'Reviewer' | 'Finance Manager';
type AdminPermission =
  | 'analytics:view'
  | 'content:publish'
  | 'vault:manage'
  | 'finance:view'
  | 'finance:payout'
  | 'tasks:view'
  | 'tasks:delegate'
  | 'users:manage'
  | 'roles:manage'
  | 'audit:export';

type AdminPanelScreen =
  | 'admin-panel'
  | 'admin-users'
  | 'admin-scholars'
  | 'admin-content'
  | 'admin-bulk-upload'
  | 'admin-payments'
  | 'admin-analytics'
  | 'admin-communications'
  | 'admin-settings'
  | 'analytics'
  | 'creator-studio'
  | 'repository'
  | 'revenue'
  | 'wallet'
  | 'tasks'
  | 'permissions';

type TaskPriority = 'Urgent' | 'High' | 'Normal' | 'Low';
type TaskStatus = 'To Do' | 'In Progress' | 'In Review' | 'Completed';

type ResourcePolicyVisibility = 'PUBLIC' | 'SUBSCRIBER' | 'PRIVATE';

interface StoredTask {
  id: string;
  title: string;
  description: string;
  module: AdminPanelScreen;
  assigneeAccountId: string | null;
  assigneeName: string;
  assigneeEmail: string | null;
  assigneeRole: AdminRoleId;
  createdByEmail: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  handoffNote?: string;
  updatedAt: string;
}

interface RoleRecord {
  id: AdminRoleId;
  description: string;
  locked: boolean;
  permissions: AdminPermission[];
}

interface StoredAccount {
  id: string;
  name: string;
  email: string;
  role: AdminRoleId;
  status: 'Active Now' | 'Idle (2h)' | 'Offline';
  online: boolean;
  initials: string;
  accentColor: string;
  passwordSalt?: string;
  passwordHash?: string;
  isEnvPrimary?: boolean;
  createdAt: string;
}

interface StoredPolicy {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  visibility: ResourcePolicyVisibility;
}

type AuditCategory = 'Access & RBAC' | 'Governance' | 'Finance & PII' | 'Content' | 'Security';
type AuditSeverity = 'Critical' | 'Elevated' | 'Standard';
type AuditActionType = 'Create' | 'Update' | 'Delete' | 'Approve' | 'Security';

interface StoredAuditLog {
  id: string;
  title: string;
  actor: string;
  actorRole?: string;
  description: string;
  highlight?: string;
  timestamp: string;
  createdAt?: string;
  tone: 'primary' | 'tertiary' | 'error' | 'neutral';
  category?: AuditCategory;
  severity?: AuditSeverity;
  actionType?: AuditActionType;
}

interface ActiveSession {
  tokenId: string;
  accountId: string;
  email: string;
  expiresAt: number;
}

interface AuthenticatedRequest extends Request {
  adminAccount?: StoredAccount;
  adminPermissions?: AdminPermission[];
  adminTokenId?: string;
}

const ALL_PERMISSIONS: AdminPermission[] = [
  'analytics:view',
  'content:publish',
  'vault:manage',
  'finance:view',
  'finance:payout',
  'tasks:view',
  'tasks:delegate',
  'users:manage',
  'roles:manage',
  'audit:export',
];

const VALID_PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);
const VALID_ROLE_IDS: AdminRoleId[] = [
  'Super Admin',
  'Admin',
  'Editor',
  'Reviewer',
  'Finance Manager',
];
const VALID_ROLE_SET = new Set<string>(VALID_ROLE_IDS);
const VALID_VISIBILITY_SET = new Set<string>(['PUBLIC', 'SUBSCRIBER', 'PRIVATE']);
const VALID_MODULE_SET = new Set<string>([
  'admin-panel',
  'admin-users',
  'admin-scholars',
  'admin-content',
  'admin-bulk-upload',
  'admin-payments',
  'admin-analytics',
  'admin-communications',
  'admin-settings',
  'analytics',
  'creator-studio',
  'repository',
  'revenue',
  'wallet',
  'tasks',
  'permissions',
]);

const governanceStore = new GovernanceStore();
const VALID_PRIORITY_SET = new Set<string>(['Urgent', 'High', 'Normal', 'Low']);
const VALID_STATUS_SET = new Set<string>(['To Do', 'In Progress', 'In Review', 'Completed']);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length >= 16
    ? process.env.ADMIN_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ENV_ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const IS_ENV_ADMIN_CONFIGURED =
  EMAIL_PATTERN.test(ENV_ADMIN_EMAIL) && ENV_ADMIN_PASSWORD.length >= 8;

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordHash(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeStringCompare(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AD';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatAuditTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} UTC • TODAY`;
}

// In-memory server-authoritative RBAC state (no plaintext secrets written to disk)
const roleMap = new Map<AdminRoleId, RoleRecord>([
  [
    'Super Admin',
    {
      id: 'Super Admin',
      description: 'Unrestricted platform governance, RBAC architecture, and security controls.',
      locked: true,
      permissions: [...ALL_PERMISSIONS],
    },
  ],
  [
    'Admin',
    {
      id: 'Admin',
      description: 'Day-to-day operations, task delegation, staff onboarding, content, and vault oversight.',
      locked: false,
      permissions: [
        'analytics:view',
        'content:publish',
        'vault:manage',
        'finance:view',
        'tasks:view',
        'tasks:delegate',
        'users:manage',
        'audit:export',
      ],
    },
  ],
  [
    'Editor',
    {
      id: 'Editor',
      description: 'Publishes research monographs, executes editorial tasks, and manages Research Vault datasets.',
      locked: false,
      permissions: ['analytics:view', 'content:publish', 'vault:manage', 'tasks:view'],
    },
  ],
  [
    'Reviewer',
    {
      id: 'Reviewer',
      description: 'Read-only access to analytics and assigned peer-review verification tasks.',
      locked: false,
      permissions: ['analytics:view', 'tasks:view'],
    },
  ],
  [
    'Finance Manager',
    {
      id: 'Finance Manager',
      description: 'Manages subscriber revenue reporting, payouts, finance tasks, and audit exports.',
      locked: false,
      permissions: ['analytics:view', 'finance:view', 'finance:payout', 'tasks:view', 'audit:export'],
    },
  ],
]);

let primaryBootstrapClaimed = false;
const accounts: StoredAccount[] = [];

if (IS_ENV_ADMIN_CONFIGURED) {
  const envName =
    ENV_ADMIN_EMAIL.split('@')[0]
      .replace(/[._-]/g, ' ')
      .replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Primary Admin';
  accounts.push({
    id: 'admin-env-primary',
    name: envName,
    email: ENV_ADMIN_EMAIL,
    role: 'Super Admin',
    status: 'Active Now',
    online: true,
    initials: deriveInitials(envName),
    accentColor: '#4d8eff',
    isEnvPrimary: true,
    createdAt: 'Configured via Environment',
  });
}

// Pre-seeded directory entries (no sign-in password until provisioned by an admin)
accounts.push(
  {
    id: 'staff-sarah-mitchell',
    name: 'Sarah Mitchell',
    email: 's.mitchell@linguistics.edu',
    role: 'Editor',
    status: 'Idle (2h)',
    online: false,
    initials: 'SM',
    accentColor: '#df7412',
    createdAt: 'Oct 18, 2024',
  },
  {
    id: 'staff-james-kowalski',
    name: 'James Kowalski',
    email: 'j.kowalski@dev.io',
    role: 'Reviewer',
    status: 'Offline',
    online: false,
    initials: 'JK',
    accentColor: '#6366f1',
    createdAt: 'Oct 29, 2024',
  }
);

const policies: StoredPolicy[] = [
  {
    id: 'res-1',
    title: 'Manuscript Archives',
    subtitle: 'Historical Bengali literature data',
    icon: 'article',
    visibility: 'SUBSCRIBER',
  },
  {
    id: 'res-2',
    title: 'Linguistic Data Sets',
    subtitle: 'Phoneme-level analysis files',
    icon: 'query_stats',
    visibility: 'PRIVATE',
  },
  {
    id: 'res-3',
    title: 'Collaborator Drafts',
    subtitle: 'Unpublished peer review notes',
    icon: 'edit_note',
    visibility: 'PRIVATE',
  },
];

const delegatedTasks: StoredTask[] = [
  {
    id: 'task-ops-1',
    title: 'Verify bilingual metadata & upload Episode 422 monograph',
    description:
      'Confirm English and Bangla abstracts, attach cleaned dataset CSV, and stage in Content Creator Studio for release.',
    module: 'creator-studio',
    assigneeAccountId: 'staff-sarah-mitchell',
    assigneeName: 'Sarah Mitchell',
    assigneeEmail: 's.mitchell@linguistics.edu',
    assigneeRole: 'Editor',
    createdByEmail: 'system@okkhor.org',
    priority: 'High',
    status: 'In Progress',
    dueDate: '2026-12-03',
    handoffNote: 'Bangla glossary pass 80% complete.',
    updatedAt: 'Today • 09:40 UTC',
  },
  {
    id: 'task-ops-2',
    title: 'Audit Episode 421 technical citations and benchmark footnotes',
    description:
      'Cross-check peer-reviewed references and retention drop-off points before opening subscriber access.',
    module: 'analytics',
    assigneeAccountId: 'staff-james-kowalski',
    assigneeName: 'James Kowalski',
    assigneeEmail: 'j.kowalski@dev.io',
    assigneeRole: 'Reviewer',
    createdByEmail: 'system@okkhor.org',
    priority: 'Normal',
    status: 'To Do',
    dueDate: '2026-12-05',
    updatedAt: 'Yesterday • 18:15 UTC',
  },
  {
    id: 'task-ops-3',
    title: 'Reconcile Q4 institutional grant settlement & payout queue',
    description:
      'Verify pending scholar payout balances in Wallet & Payouts and export settlement ledger for finance review.',
    module: 'wallet',
    assigneeAccountId: null,
    assigneeName: 'Finance Manager Queue',
    assigneeEmail: null,
    assigneeRole: 'Finance Manager',
    createdByEmail: 'system@okkhor.org',
    priority: 'Urgent',
    status: 'In Review',
    dueDate: '2026-12-01',
    handoffNote: 'Awaiting final sign-off on bank transfer batch.',
    updatedAt: 'Today • 08:12 UTC',
  },
  {
    id: 'task-ops-4',
    title: 'Lock Confidential Drafts folder & verify vault visibility rules',
    description:
      'Ensure Linguistic Data Sets and Collaborator Drafts remain strictly PRIVATE before opening launch operations.',
    module: 'repository',
    assigneeAccountId: null,
    assigneeName: 'Admin Queue',
    assigneeEmail: null,
    assigneeRole: 'Admin',
    createdByEmail: 'system@okkhor.org',
    priority: 'High',
    status: 'Completed',
    dueDate: '2026-11-30',
    handoffNote: 'Verified private policies across all restricted folders.',
    updatedAt: 'Yesterday • 21:05 UTC',
  },
];

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

const auditLogs: StoredAuditLog[] = [
  {
    id: 'log-1',
    title: 'Role Permission Matrix Updated',
    actor: 'Dr. Ariful Islam (Super Admin)',
    actorRole: 'Super Admin',
    description: 'enforced least-privilege scope for',
    highlight: 'Finance Manager · finance:payout',
    timestamp: '14:22 UTC • TODAY',
    createdAt: hoursAgoIso(1),
    tone: 'primary',
    category: 'Access & RBAC',
    severity: 'Critical',
    actionType: 'Update',
  },
  {
    id: 'log-2',
    title: 'API Gateway Credential Rotated',
    actor: 'Dr. Ariful Islam (Super Admin)',
    actorRole: 'Super Admin',
    description: 'rotated production edge signing reference for',
    highlight: 'Okkhor Platform Gateway',
    timestamp: '13:48 UTC • TODAY',
    createdAt: hoursAgoIso(3),
    tone: 'tertiary',
    category: 'Security',
    severity: 'Critical',
    actionType: 'Security',
  },
  {
    id: 'log-3',
    title: 'Financial PII Masking Audited',
    actor: 'Nadia Rahman',
    actorRole: 'Finance Manager',
    description: 'verified redacted beneficiary ledger for',
    highlight: 'Q4 Scholar Disbursement Batch',
    timestamp: '12:15 UTC • TODAY',
    createdAt: hoursAgoIso(6),
    tone: 'tertiary',
    category: 'Finance & PII',
    severity: 'Elevated',
    actionType: 'Security',
  },
  {
    id: 'log-4',
    title: 'Scholar Verification Approved',
    actor: 'Tariqul Hasan',
    actorRole: 'Admin',
    description: 'granted verified institutional publishing status to',
    highlight: 'Dr. Elena Rostova · Quantum Physics',
    timestamp: '10:34 UTC • TODAY',
    createdAt: hoursAgoIso(10),
    tone: 'primary',
    category: 'Governance',
    severity: 'Elevated',
    actionType: 'Approve',
  },
  {
    id: 'log-5',
    title: 'Access Attempt Denied',
    actor: 'Auth Guard',
    actorRole: 'System',
    description: 'blocked unauthenticated request targeting',
    highlight: 'Confidential_Drafts',
    timestamp: '09:12 UTC • TODAY',
    createdAt: hoursAgoIso(14),
    tone: 'error',
    category: 'Security',
    severity: 'Critical',
    actionType: 'Security',
  },
  {
    id: 'log-6',
    title: 'Outdated Monograph Draft Deleted',
    actor: 'Tariqul Hasan',
    actorRole: 'Admin',
    description: 'permanently removed duplicate submission',
    highlight: 'Draft_Vellum_Notes_v0.pdf',
    timestamp: 'Yesterday • 18:40 UTC',
    createdAt: hoursAgoIso(30),
    tone: 'error',
    category: 'Content',
    severity: 'Critical',
    actionType: 'Delete',
  },
  {
    id: 'log-7',
    title: 'Operational Task Delegated',
    actor: 'Dr. Ariful Islam (Super Admin)',
    actorRole: 'Super Admin',
    description: 'created high-priority compliance review for',
    highlight: 'Finance Manager · Payout Audit',
    timestamp: '3 Days Ago • 16:05 UTC',
    createdAt: hoursAgoIso(76),
    tone: 'primary',
    category: 'Governance',
    severity: 'Elevated',
    actionType: 'Create',
  },
  {
    id: 'log-8',
    title: 'Role Policy Baseline Synced',
    actor: 'Okkhor Security Engine',
    actorRole: 'System',
    description: 'verified server-side RBAC enforcement across',
    highlight: '5 Enterprise Roles',
    timestamp: '12 Days Ago • 23:10 UTC',
    createdAt: hoursAgoIso(288),
    tone: 'neutral',
    category: 'Access & RBAC',
    severity: 'Standard',
    actionType: 'Update',
  },
];

function inferAuditRole(actor: string): string {
  const normalized = actor.trim().toLowerCase();
  const matchedAccount = accounts.find(
    (a) => a.email.toLowerCase() === normalized || a.name.toLowerCase() === normalized
  );
  if (matchedAccount) return matchedAccount.role;
  if (normalized.includes('super admin')) return 'Super Admin';
  if (normalized.includes('finance')) return 'Finance Manager';
  if (normalized.includes('editor')) return 'Editor';
  if (normalized.includes('reviewer')) return 'Reviewer';
  if (normalized.includes('admin')) return 'Admin';
  return 'System';
}

function inferAuditCategory(entry: Omit<StoredAuditLog, 'id' | 'timestamp'>): AuditCategory {
  const text = `${entry.title} ${entry.description} ${entry.highlight ?? ''}`.toLowerCase();
  if (
    text.includes('pii') ||
    text.includes('payout') ||
    text.includes('payment') ||
    text.includes('wallet') ||
    text.includes('finance')
  ) {
    return 'Finance & PII';
  }
  if (
    text.includes('role') ||
    text.includes('permission') ||
    text.includes('account') ||
    text.includes('policy') ||
    text.includes('staff') ||
    text.includes('rbac')
  ) {
    return 'Access & RBAC';
  }
  if (
    text.includes('denied') ||
    text.includes('blocked') ||
    text.includes('ip ') ||
    text.includes('lock') ||
    text.includes('gateway') ||
    text.includes('credential') ||
    text.includes('login') ||
    text.includes('session') ||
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

function inferAuditActionType(entry: Omit<StoredAuditLog, 'id' | 'timestamp'>): AuditActionType {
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

function inferAuditSeverity(
  entry: Omit<StoredAuditLog, 'id' | 'timestamp'>,
  category: AuditCategory
): AuditSeverity {
  const text = `${entry.title} ${entry.description}`.toLowerCase();
  if (
    entry.tone === 'error' ||
    text.includes('revoked') ||
    text.includes('denied') ||
    text.includes('blocked') ||
    text.includes('rotated') ||
    text.includes('pii') ||
    text.includes('unmask') ||
    text.includes('suspended') ||
    text.includes('deleted') ||
    text.includes('removed') ||
    text.includes('permission') ||
    text.includes('system settings') ||
    text.includes('ip locked')
  ) {
    return 'Critical';
  }
  if (
    entry.tone === 'tertiary' ||
    category === 'Access & RBAC' ||
    category === 'Finance & PII' ||
    text.includes('approved') ||
    text.includes('role') ||
    text.includes('broadcast') ||
    text.includes('delegated')
  ) {
    return 'Elevated';
  }
  return 'Standard';
}

function appendAudit(entry: Omit<StoredAuditLog, 'id' | 'timestamp'>): void {
  const category = entry.category ?? inferAuditCategory(entry);
  const severity = entry.severity ?? inferAuditSeverity(entry, category);
  const actorRole = entry.actorRole ?? inferAuditRole(entry.actor);
  const actionType = entry.actionType ?? inferAuditActionType(entry);
  auditLogs.unshift({
    ...entry,
    actorRole,
    category,
    severity,
    actionType,
    createdAt: entry.createdAt ?? new Date().toISOString(),
    id: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: formatAuditTime(),
  });
  if (auditLogs.length > 120) {
    auditLogs.length = 120;
  }
}

const activeSessions = new Map<string, ActiveSession>();

function signSessionToken(tokenId: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  return `${tokenId}.${sig}`;
}

function issueSession(account: StoredAccount): string {
  const tokenId = crypto.randomBytes(24).toString('hex');
  activeSessions.set(tokenId, {
    tokenId,
    accountId: account.id,
    email: account.email,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return signSessionToken(tokenId);
}

function verifyBearerToken(authHeader?: string): { session: ActiveSession; account: StoredAccount } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  const dotIdx = rawToken.indexOf('.');
  if (dotIdx <= 0) return null;
  const tokenId = rawToken.slice(0, dotIdx);
  const providedSig = rawToken.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(tokenId).digest('hex');
  if (!timingSafeStringCompare(providedSig, expectedSig)) return null;

  const session = activeSessions.get(tokenId);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(tokenId);
    return null;
  }

  const account = accounts.find((a) => a.id === session.accountId);
  if (!account) {
    activeSessions.delete(tokenId);
    return null;
  }
  return { session, account };
}

function revokeSessionsForAccount(accountId: string): void {
  for (const [tokenId, sess] of activeSessions.entries()) {
    if (sess.accountId === accountId) {
      activeSessions.delete(tokenId);
    }
  }
}

function getPermissionsForRole(role: AdminRoleId): AdminPermission[] {
  return [...(roleMap.get(role)?.permissions ?? [])];
}

function sanitizeAccount(account: StoredAccount) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    status: account.status,
    online: account.online,
    initials: account.initials,
    accentColor: account.accentColor,
    hasPasswordAuth: Boolean(account.isEnvPrimary || (account.passwordHash && account.passwordSalt)),
    isEnvPrimary: Boolean(account.isEnvPrimary),
    createdAt: account.createdAt,
  };
}

function buildSessionUser(account: StoredAccount) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    permissions: getPermissionsForRole(account.role),
    initials: account.initials,
  };
}

function getVisibleTasksForAccount(account?: StoredAccount): StoredTask[] {
  if (!account) return [];
  const perms = getPermissionsForRole(account.role);
  if (perms.includes('tasks:delegate') || account.role === 'Super Admin') {
    return delegatedTasks.map((t) => ({ ...t }));
  }
  return delegatedTasks
    .filter(
      (t) =>
        t.assigneeAccountId === account.id ||
        (t.assigneeAccountId === null && t.assigneeRole === account.role) ||
        t.assigneeRole === account.role
    )
    .map((t) => ({ ...t }));
}

function buildRbacSnapshot(viewerAccount?: StoredAccount) {
  return {
    roles: Array.from(roleMap.values()).map((r) => ({
      ...r,
      permissions: [...r.permissions],
    })),
    accounts: accounts.map(sanitizeAccount),
    policies: policies.map((p) => ({ ...p })),
    auditLogs: auditLogs.slice(0, 40),
    tasks: getVisibleTasksForAccount(viewerAccount),
  };
}

// Simple sliding-window auth rate limiter
const authAttempts = new Map<string, number[]>();
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 15;

function checkAuthRateLimit(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const recent = (authAttempts.get(key) ?? []).filter((ts) => now - ts < AUTH_WINDOW_MS);
  if (recent.length >= AUTH_MAX_ATTEMPTS) {
    res.status(429).json({ error: 'Too many authentication attempts. Please wait a minute and retry.' });
    return;
  }
  recent.push(now);
  authAttempts.set(key, recent);
  next();
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const verified = verifyBearerToken(req.headers.authorization);
  if (!verified) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  req.adminAccount = verified.account;
  req.adminPermissions = getPermissionsForRole(verified.account.role);
  req.adminTokenId = verified.session.tokenId;
  next();
}

function requirePermission(permission: AdminPermission) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const perms = req.adminPermissions ?? [];
    if (!perms.includes(permission)) {
      appendAudit({
        title: 'RBAC Action Blocked',
        actor: req.adminAccount?.email ?? 'Unknown',
        description: `lacked required permission (${permission}) for`,
        highlight: req.path,
        tone: 'error',
      });
      res.status(403).json({
        error: `Access denied. Your role (${req.adminAccount?.role ?? 'Unknown'}) requires "${permission}" permission.`,
      });
      return;
    }
    next();
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // 1. Public Admin Configuration Status (exposes NO secrets or emails)
  app.get('/api/admin/status', (_req, res) => {
    const configured = IS_ENV_ADMIN_CONFIGURED || primaryBootstrapClaimed;
    res.json({
      configured,
      needsBootstrap: !configured,
      envConfigured: IS_ENV_ADMIN_CONFIGURED,
    });
  });

  // 2. One-Time First-Run Admin Claim / Bootstrap (locks permanently once claimed or if env is configured)
  app.post('/api/admin/bootstrap', checkAuthRateLimit, (req, res) => {
    if (IS_ENV_ADMIN_CONFIGURED || primaryBootstrapClaimed) {
      res.status(409).json({
        error: 'Primary admin account is already configured. Please sign in with your admin email and password.',
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!EMAIL_PATTERN.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Enter a valid admin email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be between 8 and 128 characters.' });
      return;
    }

    const displayName =
      rawName.slice(0, 80) ||
      email
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c: string) => c.toUpperCase()) ||
      'Primary Admin';

    const { salt, hash } = hashPassword(password);
    const primaryAdmin: StoredAccount = {
      id: `admin-${Date.now()}`,
      name: displayName,
      email,
      role: 'Super Admin',
      status: 'Active Now',
      online: true,
      initials: deriveInitials(displayName),
      accentColor: '#4d8eff',
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: 'Claimed via Setup',
    };

    // Atomically lock bootstrap
    primaryBootstrapClaimed = true;
    accounts.unshift(primaryAdmin);

    appendAudit({
      title: 'Primary Super Admin Claimed',
      actor: email,
      description: 'initialized Okkhor Admin Panel credentials as',
      highlight: 'Super Admin',
      tone: 'primary',
    });

    const token = issueSession(primaryAdmin);
    res.status(201).json({
      token,
      session: buildSessionUser(primaryAdmin),
      rbac: buildRbacSnapshot(primaryAdmin),
    });
  });

  // 3. Admin Email & Password Login (verifies env credentials OR scrypt-hashed RBAC accounts)
  app.post('/api/admin/login', checkAuthRateLimit, (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_PATTERN.test(email) || !password || password.length > 128) {
      res.status(400).json({ error: 'Enter both a valid email address and password.' });
      return;
    }

    let matchedAccount: StoredAccount | null = null;

    // Configured environment admin always takes precedence
    if (
      IS_ENV_ADMIN_CONFIGURED &&
      timingSafeStringCompare(email, ENV_ADMIN_EMAIL) &&
      timingSafeStringCompare(password, ENV_ADMIN_PASSWORD)
    ) {
      matchedAccount = accounts.find((a) => a.isEnvPrimary) ?? null;
    }

    // Check registered RBAC staff accounts with scrypt hashes
    if (!matchedAccount) {
      const candidate = accounts.find(
        (a) => a.email.toLowerCase() === email && a.passwordHash && a.passwordSalt
      );
      if (
        candidate &&
        candidate.passwordSalt &&
        candidate.passwordHash &&
        verifyPasswordHash(password, candidate.passwordSalt, candidate.passwordHash)
      ) {
        matchedAccount = candidate;
      }
    }

    if (!matchedAccount) {
      appendAudit({
        title: 'Failed Admin Sign-In',
        actor: email,
        description: 'presented invalid credentials at',
        highlight: 'Okkhor Admin Gate',
        tone: 'error',
      });
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    matchedAccount.online = true;
    matchedAccount.status = 'Active Now';

    appendAudit({
      title: 'Admin Session Authenticated',
      actor: matchedAccount.email,
      description: 'signed into Okkhor Admin Panel with role',
      highlight: matchedAccount.role,
      tone: 'primary',
    });

    const token = issueSession(matchedAccount);
    res.json({
      token,
      session: buildSessionUser(matchedAccount),
      rbac: buildRbacSnapshot(matchedAccount),
    });
  });

  // 4. Admin Logout (revokes server-side session)
  app.post('/api/admin/logout', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    if (req.adminTokenId) {
      activeSessions.delete(req.adminTokenId);
    }
    if (req.adminAccount) {
      appendAudit({
        title: 'Admin Signed Out',
        actor: req.adminAccount.email,
        description: 'terminated active session from',
        highlight: 'Okkhor Admin Panel',
        tone: 'neutral',
      });
    }
    res.json({ ok: true });
  });

  // 5. Current Session Introspection
  app.get('/api/admin/me', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      session: buildSessionUser(req.adminAccount!),
    });
  });

  // 6. Read Full RBAC Directory, Role Matrix, Policies, Tasks & Audit Logs
  app.get('/api/admin/rbac', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    res.json(buildRbacSnapshot(req.adminAccount));
  });

  // 7. Create / Invite Admin or Staff Account with Role & Password
  app.post(
    '/api/admin/users',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthenticatedRequest, res) => {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const role = typeof req.body?.role === 'string' ? req.body.role.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!EMAIL_PATTERN.test(email) || email.length > 160) {
        res.status(400).json({ error: 'Provide a valid institutional email address.' });
        return;
      }
      if (!VALID_ROLE_SET.has(role)) {
        res.status(400).json({ error: 'Select a valid RBAC role.' });
        return;
      }
      if (role === 'Super Admin' && req.adminAccount?.role !== 'Super Admin') {
        res.status(403).json({ error: 'Only a Super Admin can grant the Super Admin role.' });
        return;
      }
      if (accounts.some((a) => a.email.toLowerCase() === email)) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      if (password && (password.length < 8 || password.length > 128)) {
        res.status(400).json({ error: 'Account password must be 8–128 characters.' });
        return;
      }

      const displayName =
        rawName.slice(0, 80) ||
        email
          .split('@')[0]
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (c: string) => c.toUpperCase()) ||
        'Invited Staff';

      const colors = ['#4d8eff', '#df7412', '#10b981', '#8b5cf6', '#ec4899'];
      const accentColor = colors[accounts.length % colors.length];
      const hashed = password ? hashPassword(password) : null;

      const created: StoredAccount = {
        id: `staff-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        name: displayName,
        email,
        role: role as AdminRoleId,
        status: hashed ? 'Offline' : 'Idle (2h)',
        online: false,
        initials: deriveInitials(displayName),
        accentColor,
        passwordSalt: hashed?.salt,
        passwordHash: hashed?.hash,
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
        }),
      };

      accounts.unshift(created);
      appendAudit({
        title: hashed ? 'Admin Account Provisioned' : 'Staff Member Invited',
        actor: req.adminAccount!.email,
        description: `assigned ${role} role${hashed ? ' with panel login' : ''} to`,
        highlight: email,
        tone: 'tertiary',
      });

      res.status(201).json({
        account: sanitizeAccount(created),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // 8. Reassign Account Role
  app.patch(
    '/api/admin/users/:id/role',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthenticatedRequest, res) => {
      const targetId = String(req.params.id || '');
      const nextRole = typeof req.body?.role === 'string' ? req.body.role.trim() : '';

      if (!VALID_ROLE_SET.has(nextRole)) {
        res.status(400).json({ error: 'Invalid RBAC role specified.' });
        return;
      }

      const target = accounts.find((a) => a.id === targetId);
      if (!target) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      if (
        (target.role === 'Super Admin' || nextRole === 'Super Admin') &&
        req.adminAccount?.role !== 'Super Admin'
      ) {
        res.status(403).json({ error: 'Only a Super Admin can modify Super Admin assignments.' });
        return;
      }

      if (target.role === 'Super Admin' && nextRole !== 'Super Admin') {
        const superAdminCount = accounts.filter((a) => a.role === 'Super Admin').length;
        if (superAdminCount <= 1) {
          res.status(400).json({ error: 'Cannot downgrade the only remaining Super Admin.' });
          return;
        }
      }

      const prevRole = target.role;
      target.role = nextRole as AdminRoleId;

      appendAudit({
        title: 'RBAC Role Updated',
        actor: req.adminAccount!.email,
        description: `changed ${target.email} from ${prevRole} to`,
        highlight: nextRole,
        tone: 'primary',
      });

      res.json({
        account: sanitizeAccount(target),
        session: buildSessionUser(req.adminAccount!),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // 9. Revoke / Delete Staff Account
  app.delete(
    '/api/admin/users/:id',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthenticatedRequest, res) => {
      const targetId = String(req.params.id || '');
      const idx = accounts.findIndex((a) => a.id === targetId);
      if (idx === -1) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const target = accounts[idx];
      if (target.id === req.adminAccount?.id) {
        res.status(400).json({ error: 'You cannot revoke your own currently active admin account.' });
        return;
      }
      if (target.isEnvPrimary) {
        res.status(400).json({ error: 'Environment-configured primary admin cannot be removed here.' });
        return;
      }
      if (target.role === 'Super Admin' && req.adminAccount?.role !== 'Super Admin') {
        res.status(403).json({ error: 'Only a Super Admin can revoke another Super Admin.' });
        return;
      }

      accounts.splice(idx, 1);
      revokeSessionsForAccount(target.id);

      appendAudit({
        title: 'Admin Access Revoked',
        actor: req.adminAccount!.email,
        description: `revoked account and terminated sessions for`,
        highlight: target.email,
        tone: 'error',
      });

      res.json({ rbac: buildRbacSnapshot(req.adminAccount) });
    }
  );

  // 10. Update Role Permission Matrix
  app.patch(
    '/api/admin/roles/:roleId/permissions',
    requireAdminAuth,
    requirePermission('roles:manage'),
    (req: AuthenticatedRequest, res) => {
      const roleId = decodeURIComponent(String(req.params.roleId || '')) as AdminRoleId;
      const roleRecord = roleMap.get(roleId);
      if (!roleRecord) {
        res.status(404).json({ error: 'Role not found.' });
        return;
      }
      if (roleRecord.locked) {
        res.status(400).json({ error: 'Super Admin permissions are locked to prevent administrative lockout.' });
        return;
      }

      const rawPerms = req.body?.permissions;
      if (!Array.isArray(rawPerms)) {
        res.status(400).json({ error: 'Permissions must be an array.' });
        return;
      }

      const cleaned = Array.from(
        new Set(
          rawPerms.filter(
            (p): p is AdminPermission => typeof p === 'string' && VALID_PERMISSION_SET.has(p)
          )
        )
      );

      roleRecord.permissions = cleaned;
      appendAudit({
        title: 'Role Permission Matrix Updated',
        actor: req.adminAccount!.email,
        description: `updated ${roleRecord.id} permissions (${cleaned.length} granted) on`,
        highlight: roleRecord.id,
        tone: 'tertiary',
      });

      res.json({
        session: buildSessionUser(req.adminAccount!),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // 11. Update Repository Visibility Policy
  app.patch(
    '/api/admin/policies/:id',
    requireAdminAuth,
    requirePermission('roles:manage'),
    (req: AuthenticatedRequest, res) => {
      const policyId = String(req.params.id || '');
      const visibility = typeof req.body?.visibility === 'string' ? req.body.visibility.trim() : '';
      if (!VALID_VISIBILITY_SET.has(visibility)) {
        res.status(400).json({ error: 'Invalid visibility policy.' });
        return;
      }

      const target = policies.find((p) => p.id === policyId);
      if (!target) {
        res.status(404).json({ error: 'Policy not found.' });
        return;
      }

      target.visibility = visibility as ResourcePolicyVisibility;
      appendAudit({
        title: 'Repository Visibility Updated',
        actor: req.adminAccount!.email,
        description: `changed visibility of ${target.title} to`,
        highlight: visibility,
        tone: 'primary',
      });

      res.json({ rbac: buildRbacSnapshot(req.adminAccount) });
    }
  );

  // 12. List Operational Tasks (scoped by caller RBAC visibility)
  app.get(
    '/api/admin/tasks',
    requireAdminAuth,
    requirePermission('tasks:view'),
    (req: AuthenticatedRequest, res) => {
      res.json({ tasks: getVisibleTasksForAccount(req.adminAccount) });
    }
  );

  // 13. Delegate New Operational Task (requires tasks:delegate)
  app.post(
    '/api/admin/tasks',
    requireAdminAuth,
    requirePermission('tasks:delegate'),
    (req: AuthenticatedRequest, res) => {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const moduleName = typeof req.body?.module === 'string' ? req.body.module.trim() : '';
      const assigneeAccountId =
        typeof req.body?.assigneeAccountId === 'string' && req.body.assigneeAccountId.trim()
          ? req.body.assigneeAccountId.trim()
          : null;
      const rawRole =
        typeof req.body?.assigneeRole === 'string' ? req.body.assigneeRole.trim() : '';
      const priority = typeof req.body?.priority === 'string' ? req.body.priority.trim() : 'Normal';
      const dueDate =
        typeof req.body?.dueDate === 'string' ? req.body.dueDate.trim().slice(0, 32) : '';

      if (title.length < 3 || title.length > 140) {
        res.status(400).json({ error: 'Task title must be between 3 and 140 characters.' });
        return;
      }
      if (description.length > 600) {
        res.status(400).json({ error: 'Task brief must be 600 characters or fewer.' });
        return;
      }
      if (!VALID_MODULE_SET.has(moduleName)) {
        res.status(400).json({ error: 'Select a valid Okkhor Admin module.' });
        return;
      }
      if (!VALID_PRIORITY_SET.has(priority)) {
        res.status(400).json({ error: 'Select a valid task priority.' });
        return;
      }

      let resolvedRole: AdminRoleId;
      let resolvedName: string;
      let resolvedEmail: string | null = null;
      let resolvedAccountId: string | null = null;

      if (assigneeAccountId) {
        const assignee = accounts.find((a) => a.id === assigneeAccountId);
        if (!assignee) {
          res.status(404).json({ error: 'Selected staff account was not found.' });
          return;
        }
        resolvedRole = assignee.role;
        resolvedName = assignee.name;
        resolvedEmail = assignee.email;
        resolvedAccountId = assignee.id;
      } else {
        if (!VALID_ROLE_SET.has(rawRole)) {
          res.status(400).json({ error: 'Select an assignee or target RBAC role.' });
          return;
        }
        resolvedRole = rawRole as AdminRoleId;
        resolvedName = `${resolvedRole} Queue`;
      }

      const task: StoredTask = {
        id: `task-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        title,
        description,
        module: moduleName as AdminPanelScreen,
        assigneeAccountId: resolvedAccountId,
        assigneeName: resolvedName,
        assigneeEmail: resolvedEmail,
        assigneeRole: resolvedRole,
        createdByEmail: req.adminAccount!.email,
        priority: priority as TaskPriority,
        status: 'To Do',
        dueDate: dueDate || new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
        updatedAt: formatAuditTime(),
      };

      delegatedTasks.unshift(task);
      appendAudit({
        title: 'Operational Task Delegated',
        actor: req.adminAccount!.email,
        description: `delegated "${task.title}" (${task.priority}) to`,
        highlight: `${task.assigneeName} (${task.assigneeRole})`,
        tone: 'tertiary',
      });

      res.status(201).json({
        task,
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // 14. Update Operational Task Status, Handoff Note, or Assignment
  app.patch(
    '/api/admin/tasks/:id',
    requireAdminAuth,
    requirePermission('tasks:view'),
    (req: AuthenticatedRequest, res) => {
      const taskId = String(req.params.id || '');
      const task = delegatedTasks.find((t) => t.id === taskId);
      if (!task) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }

      const canDelegate = Boolean(
        req.adminPermissions?.includes('tasks:delegate') || req.adminAccount?.role === 'Super Admin'
      );
      const isAssignedToCaller =
        task.assigneeAccountId === req.adminAccount?.id ||
        task.assigneeRole === req.adminAccount?.role;

      if (!canDelegate && !isAssignedToCaller) {
        appendAudit({
          title: 'Task Update Denied',
          actor: req.adminAccount?.email ?? 'Unknown',
          description: 'attempted to modify unassigned task',
          highlight: task.title,
          tone: 'error',
        });
        res.status(403).json({
          error: 'You can only update status on operational tasks assigned to you or your role.',
        });
        return;
      }

      const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : undefined;
      const nextHandoff =
        typeof req.body?.handoffNote === 'string' ? req.body.handoffNote.trim().slice(0, 240) : undefined;
      const nextPriority =
        typeof req.body?.priority === 'string' ? req.body.priority.trim() : undefined;
      const hasAssigneeUpdate =
        req.body && ('assigneeAccountId' in req.body || 'assigneeRole' in req.body);

      if (nextStatus !== undefined) {
        if (!VALID_STATUS_SET.has(nextStatus)) {
          res.status(400).json({ error: 'Invalid task status.' });
          return;
        }
        task.status = nextStatus as TaskStatus;
      }

      if (nextHandoff !== undefined) {
        task.handoffNote = nextHandoff || undefined;
      }

      if (nextPriority !== undefined || hasAssigneeUpdate) {
        if (!canDelegate) {
          res.status(403).json({ error: 'Only roles with Task Delegation permission can reassign or reprioritize tasks.' });
          return;
        }
        if (nextPriority !== undefined) {
          if (!VALID_PRIORITY_SET.has(nextPriority)) {
            res.status(400).json({ error: 'Invalid task priority.' });
            return;
          }
          task.priority = nextPriority as TaskPriority;
        }
        if (hasAssigneeUpdate) {
          const rawAcctId =
            typeof req.body.assigneeAccountId === 'string' && req.body.assigneeAccountId.trim()
              ? req.body.assigneeAccountId.trim()
              : null;
          const rawRole =
            typeof req.body.assigneeRole === 'string' ? req.body.assigneeRole.trim() : '';

          if (rawAcctId) {
            const assignee = accounts.find((a) => a.id === rawAcctId);
            if (!assignee) {
              res.status(404).json({ error: 'Selected assignee account was not found.' });
              return;
            }
            task.assigneeAccountId = assignee.id;
            task.assigneeName = assignee.name;
            task.assigneeEmail = assignee.email;
            task.assigneeRole = assignee.role;
          } else if (VALID_ROLE_SET.has(rawRole)) {
            task.assigneeAccountId = null;
            task.assigneeEmail = null;
            task.assigneeRole = rawRole as AdminRoleId;
            task.assigneeName = `${rawRole} Queue`;
          } else {
            res.status(400).json({ error: 'Provide a valid assignee account or RBAC role.' });
            return;
          }
        }
      }

      task.updatedAt = formatAuditTime();

      appendAudit({
        title: hasAssigneeUpdate ? 'Task Reassigned' : 'Task Status Updated',
        actor: req.adminAccount!.email,
        description: hasAssigneeUpdate
          ? `reassigned "${task.title}" to`
          : `updated "${task.title}" to`,
        highlight: hasAssigneeUpdate ? `${task.assigneeName} (${task.assigneeRole})` : task.status,
        tone: 'primary',
      });

      res.json({
        task,
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // 15. Delete / Cancel Delegated Operational Task (requires tasks:delegate)
  app.delete(
    '/api/admin/tasks/:id',
    requireAdminAuth,
    requirePermission('tasks:delegate'),
    (req: AuthenticatedRequest, res) => {
      const taskId = String(req.params.id || '');
      const idx = delegatedTasks.findIndex((t) => t.id === taskId);
      if (idx === -1) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }

      const [removed] = delegatedTasks.splice(idx, 1);
      appendAudit({
        title: 'Delegated Task Removed',
        actor: req.adminAccount!.email,
        description: `removed operational task`,
        highlight: removed.title,
        tone: 'neutral',
      });

      res.json({ rbac: buildRbacSnapshot(req.adminAccount) });
    }
  );

  // ============================================================================
  // Platform Governance Endpoints (strictly authenticated + RBAC permission gated)
  // ============================================================================

  // G1. Fetch Governance Snapshot
  app.get('/api/admin/governance', requireAdminAuth, (_req: AuthenticatedRequest, res) => {
    res.json({ governance: governanceStore.snapshot() });
  });

  // G2. Resolve Pending Platform Approval (requires tasks:delegate or users:manage)
  app.patch(
    '/api/admin/governance/approvals/:id',
    requireAdminAuth,
    (req: AuthenticatedRequest, res) => {
      const perms = req.adminPermissions || [];
      if (!perms.includes('tasks:delegate') && !perms.includes('users:manage')) {
        res.status(403).json({ error: 'Insufficient role permissions to resolve platform approvals.' });
        return;
      }
      const id = String(req.params.id || '');
      const decision = req.body?.decision === 'approved' ? 'approved' : req.body?.decision === 'rejected' ? 'rejected' : null;
      if (!decision) {
        res.status(400).json({ error: 'Decision must be "approved" or "rejected".' });
        return;
      }
      const target = governanceStore.approvals.find((a) => a.id === id);
      if (!target) {
        res.status(404).json({ error: 'Approval item not found.' });
        return;
      }
      target.status = decision;
      appendAudit({
        title: decision === 'approved' ? 'Governance Approval Granted' : 'Governance Request Declined',
        actor: req.adminAccount!.email,
        description: `${decision} "${target.title}" for`,
        highlight: target.category,
        tone: decision === 'approved' ? 'primary' : 'error',
      });
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G3. Update Platform Learner (suspend/reactivate or edit role — requires users:manage)
  app.patch(
    '/api/admin/governance/learners/:id',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id || '');
      const learner = governanceStore.learners.find((u) => u.id === id);
      if (!learner) {
        res.status(404).json({ error: 'Learner account not found.' });
        return;
      }
      const validRoles = new Set(['Learner', 'Researcher', 'Moderator']);
      const validStatuses = new Set(['Active', 'Suspended', 'Pending']);
      if (typeof req.body?.role === 'string' && validRoles.has(req.body.role)) {
        learner.role = req.body.role as 'Learner' | 'Researcher' | 'Moderator';
        appendAudit({
          title: 'Learner Role Updated',
          actor: req.adminAccount!.email,
          description: `updated ${learner.email} role to`,
          highlight: learner.role,
          tone: 'primary',
        });
      }
      if (typeof req.body?.status === 'string' && validStatuses.has(req.body.status)) {
        learner.status = req.body.status as 'Active' | 'Suspended' | 'Pending';
        appendAudit({
          title: learner.status === 'Suspended' ? 'Learner Account Suspended' : 'Learner Account Reactivated',
          actor: req.adminAccount!.email,
          description: `set ${learner.email} account status to`,
          highlight: learner.status,
          tone: learner.status === 'Suspended' ? 'error' : 'primary',
        });
      }
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G4. Toggle IP Lock on Login Audit (requires users:manage)
  app.patch(
    '/api/admin/governance/login-audits/:id/lock',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id || '');
      const entry = governanceStore.loginAudits.find((a) => a.id === id);
      if (!entry) {
        res.status(404).json({ error: 'Audit record not found.' });
        return;
      }
      entry.ipLocked = !entry.ipLocked;
      appendAudit({
        title: entry.ipLocked ? 'Suspicious IP Locked' : 'IP Lock Released',
        actor: req.adminAccount!.email,
        description: `${entry.ipLocked ? 'blocked' : 'unblocked'} source address`,
        highlight: entry.ip,
        tone: entry.ipLocked ? 'error' : 'neutral',
      });
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G5. Verify / Approve Platform Scholar (requires users:manage)
  app.patch(
    '/api/admin/governance/scholars/:id/approve',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id || '');
      const scholar = governanceStore.scholars.find((s) => s.id === id);
      if (!scholar) {
        res.status(404).json({ error: 'Scholar profile not found.' });
        return;
      }
      scholar.status = 'Verified';
      scholar.recentChanges.unshift({
        title: 'Credentials Approved',
        detail: `Verified by ${req.adminAccount!.email} · Just now`,
      });
      appendAudit({
        title: 'Scholar Profile Verified',
        actor: req.adminAccount!.email,
        description: `verified scholar credentials for`,
        highlight: scholar.name,
        tone: 'primary',
      });
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G6. Moderate Content Item Status or Delete (requires content:publish)
  app.patch(
    '/api/admin/governance/content/:id',
    requireAdminAuth,
    requirePermission('content:publish'),
    (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id || '');
      const item = governanceStore.contentItems.find((c) => c.id === id);
      if (!item) {
        res.status(404).json({ error: 'Content asset not found.' });
        return;
      }
      const validStatuses = new Set(['Published', 'Draft', 'Pending Review', 'Archived']);
      const nextStatus = typeof req.body?.status === 'string' ? req.body.status : '';
      if (!validStatuses.has(nextStatus)) {
        res.status(400).json({ error: 'Invalid content status.' });
        return;
      }
      item.status = nextStatus as 'Published' | 'Draft' | 'Pending Review' | 'Archived';
      item.modifiedDate = 'Just now';
      appendAudit({
        title: 'Content Moderation Updated',
        actor: req.adminAccount!.email,
        description: `moved "${item.title}" to`,
        highlight: item.status,
        tone: item.status === 'Published' ? 'primary' : 'tertiary',
      });
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  app.delete(
    '/api/admin/governance/content/:id',
    requireAdminAuth,
    requirePermission('content:publish'),
    (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id || '');
      const idx = governanceStore.contentItems.findIndex((c) => c.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Content asset not found.' });
        return;
      }
      const [removed] = governanceStore.contentItems.splice(idx, 1);
      appendAudit({
        title: 'Content Asset Removed',
        actor: req.adminAccount!.email,
        description: `removed moderated asset`,
        highlight: removed.title,
        tone: 'error',
      });
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G7. Bulk Ingestion Batch Mutations (requires vault:manage)
  app.post(
    '/api/admin/governance/bulk-publish',
    requireAdminAuth,
    requirePermission('vault:manage'),
    (req: AuthenticatedRequest, res) => {
      const rawFiles = Array.isArray(req.body?.files) ? req.body.files : [];
      const sanitized = rawFiles
        .filter((f: unknown): f is { fileName: string; type?: string; targetField?: string } =>
          Boolean(f && typeof f === 'object' && typeof (f as { fileName?: unknown }).fileName === 'string')
        )
        .slice(0, 25);

      if (sanitized.length === 0) {
        res.status(400).json({ error: 'At least one validated file is required to publish a batch.' });
        return;
      }

      for (const file of sanitized) {
        const cleanName = file.fileName.trim().slice(0, 120);
        if (!cleanName) continue;
        const iconType =
          file.type === 'Video' ? 'movie' : file.type === 'Dataset' ? 'dataset' : 'description';
        governanceStore.contentItems.unshift({
          id: `gc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title: cleanName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
          formatMeta: `Ingested ${file.type || 'Asset'} · Field: ${file.targetField || 'lecture_url'}`,
          category: 'Science',
          difficulty: 'Intermediate',
          status: 'Pending Review',
          author: req.adminAccount!.name,
          authorInitials: req.adminAccount!.initials,
          modifiedDate: 'Just now',
          iconType,
        });
      }

      governanceStore.batchFiles = [];

      appendAudit({
        title: 'Bulk Ingestion Published',
        actor: req.adminAccount!.email,
        description: `ingested ${sanitized.length} batch asset${sanitized.length === 1 ? '' : 's'} into`,
        highlight: 'Content Review Queue',
        tone: 'primary',
      });

      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G8. Log PII Masking Override Audit Event (requires finance:view)
  app.post(
    '/api/admin/governance/payments/pii-audit',
    requireAdminAuth,
    requirePermission('finance:view'),
    (req: AuthenticatedRequest, res) => {
      const revealed = Boolean(req.body?.revealed);
      appendAudit({
        title: revealed ? 'Financial PII Masking Override' : 'Financial PII Masking Restored',
        actor: req.adminAccount!.email,
        description: revealed
          ? 'temporarily unmasked banking references in'
          : 're-enabled masked account display in',
        highlight: 'Payments & Settlements',
        tone: revealed ? 'tertiary' : 'neutral',
      });
      res.json({ rbac: buildRbacSnapshot(req.adminAccount) });
    }
  );

  // G9. Publish Platform Broadcast Announcement (requires tasks:delegate)
  app.post(
    '/api/admin/governance/broadcasts',
    requireAdminAuth,
    requirePermission('tasks:delegate'),
    (req: AuthenticatedRequest, res) => {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
      const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 500) : '';
      const audience =
        req.body?.audience === 'Scholars' || req.body?.audience === 'Subscribers'
          ? req.body.audience
          : 'Global';
      const channel = req.body?.channel === 'email' ? 'email' : 'in-app';
      const deliveredText =
        typeof req.body?.deliveredText === 'string' ? req.body.deliveredText.slice(0, 24) : '12,482';

      if (title.length < 3 || body.length < 5) {
        res.status(400).json({ error: 'Provide both an announcement title and message body.' });
        return;
      }

      governanceStore.broadcasts.unshift({
        id: `bc-${Date.now()}`,
        title,
        subtitle: body.slice(0, 110),
        date: 'Today',
        time: 'Just now',
        audience,
        channel,
        openRate: 100,
        deliveredText,
        icon: channel === 'email' ? 'mail' : 'campaign',
      });

      appendAudit({
        title: 'Platform Broadcast Published',
        actor: req.adminAccount!.email,
        description: `sent "${title}" via ${channel} to`,
        highlight: audience,
        tone: 'tertiary',
      });

      res.status(201).json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G10. Update Platform System Settings (requires roles:manage)
  app.patch(
    '/api/admin/governance/settings',
    requireAdminAuth,
    requirePermission('roles:manage'),
    (req: AuthenticatedRequest, res) => {
      const body = req.body || {};
      const cfg = governanceStore.systemConfig;
      if (body.language === 'en' || body.language === 'bn') cfg.language = body.language;
      if (typeof body.mfaEnabled === 'boolean') cfg.mfaEnabled = body.mfaEnabled;
      if (
        body.sessionTimeout === '15 Minutes' ||
        body.sessionTimeout === '30 Minutes' ||
        body.sessionTimeout === '1 Hour'
      ) {
        cfg.sessionTimeout = body.sessionTimeout;
      }
      if (
        body.rateLimit === '5k req/min' ||
        body.rateLimit === '10k req/min' ||
        body.rateLimit === '25k req/min'
      ) {
        cfg.rateLimit = body.rateLimit;
      }
      if (typeof body.autoBackups === 'boolean') cfg.autoBackups = body.autoBackups;
      if (typeof body.biometricsEnabled === 'boolean') cfg.biometricsEnabled = body.biometricsEnabled;

      appendAudit({
        title: 'System Parameters Updated',
        actor: req.adminAccount!.email,
        description: `updated global configuration (MFA: ${cfg.mfaEnabled ? 'ON' : 'OFF'}, Timeout: ${cfg.sessionTimeout})`,
        highlight: cfg.rateLimit,
        tone: 'primary',
      });

      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G11. Rotate Server-Managed Gateway Reference (requires roles:manage)
  app.post(
    '/api/admin/governance/settings/rotate-key',
    requireAdminAuth,
    requirePermission('roles:manage'),
    (req: AuthenticatedRequest, res) => {
      const nextRef = governanceStore.rotateGatewayKey(formatAuditTime());
      appendAudit({
        title: 'API Gateway Credential Rotated',
        actor: req.adminAccount!.email,
        description: 'rotated server-managed gateway credential to',
        highlight: nextRef,
        tone: 'tertiary',
      });
      res.json({
        governance: governanceStore.snapshot(),
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // G12. Server-Verified Admin Audit Log CSV Export (requires audit:export)
  app.post(
    '/api/admin/audit-logs/export',
    requireAdminAuth,
    requirePermission('audit:export'),
    (req: AuthenticatedRequest, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const scope = body.scope === 'all' ? 'all' : 'filtered';
      const roleFilter = typeof body.role === 'string' ? body.role.slice(0, 60) : 'All';
      const actionTypeFilter = typeof body.actionType === 'string' ? body.actionType.slice(0, 30) : 'All';
      const severityFilter = typeof body.severity === 'string' ? body.severity.slice(0, 30) : 'All';
      const categoryFilter = typeof body.category === 'string' ? body.category.slice(0, 40) : 'All';
      const timeRange = typeof body.timeRange === 'string' ? body.timeRange.slice(0, 20) : 'all';
      const startDate = typeof body.startDate === 'string' ? body.startDate.slice(0, 20) : '';
      const endDate = typeof body.endDate === 'string' ? body.endDate.slice(0, 20) : '';
      const elevatedOnly = Boolean(body.elevatedOnly);
      const search = typeof body.search === 'string' ? body.search.trim().slice(0, 120).toLowerCase() : '';

      const elevatedSet = new Set(['Super Admin', 'Admin', 'Finance Manager']);
      const now = Date.now();
      const windowMap: Record<string, number> = {
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
      };
      const startMs = startDate ? Date.parse(`${startDate}T00:00:00`) : NaN;
      const endMs = endDate ? Date.parse(`${endDate}T23:59:59.999`) : NaN;

      const records = auditLogs.filter((entry) => {
        if (scope === 'all') return true;
        const resolvedRole = entry.actorRole ?? inferAuditRole(entry.actor);
        const resolvedCat = entry.category ?? inferAuditCategory(entry);
        const resolvedSev = entry.severity ?? inferAuditSeverity(entry, resolvedCat);
        const resolvedAct = entry.actionType ?? inferAuditActionType(entry);
        const entryMs = entry.createdAt ? Date.parse(entry.createdAt) : now;

        if (roleFilter !== 'All' && resolvedRole !== roleFilter) return false;
        if (actionTypeFilter !== 'All' && resolvedAct !== actionTypeFilter) return false;
        if (severityFilter !== 'All' && resolvedSev !== severityFilter) return false;
        if (categoryFilter !== 'All' && resolvedCat !== categoryFilter) return false;
        if (elevatedOnly && !elevatedSet.has(resolvedRole)) return false;

        if (timeRange in windowMap && !Number.isNaN(entryMs)) {
          if (now - entryMs > windowMap[timeRange]) return false;
        } else if (timeRange === 'custom' && !Number.isNaN(entryMs)) {
          if (!Number.isNaN(startMs) && entryMs < startMs) return false;
          if (!Number.isNaN(endMs) && entryMs > endMs) return false;
        }

        if (search) {
          const haystack = `${entry.title} ${entry.actor} ${resolvedRole} ${resolvedAct} ${resolvedCat} ${entry.description} ${entry.highlight ?? ''} ${entry.timestamp}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      });

      const escapeServerCsvCell = (val: string | number | null | undefined): string => {
        let str = String(val ?? '');
        if (/^[=+\-@\t\r]/.test(str)) {
          str = `'${str}`;
        }
        if (/[",\r\n]/.test(str)) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const headers = [
        'Event ID',
        'Recorded At (ISO UTC)',
        'Display Timestamp',
        'Actor',
        'Role',
        'Elevated Role',
        'Action Type',
        'Severity',
        'Governance Domain',
        'Action Title',
        'Description',
        'Target Resource',
      ];

      const rows = records.map((entry) => {
        const resolvedRole = entry.actorRole ?? inferAuditRole(entry.actor);
        const resolvedCat = entry.category ?? inferAuditCategory(entry);
        const resolvedSev = entry.severity ?? inferAuditSeverity(entry, resolvedCat);
        const resolvedAct = entry.actionType ?? inferAuditActionType(entry);
        return [
          entry.id,
          entry.createdAt ?? new Date().toISOString(),
          entry.timestamp,
          entry.actor,
          resolvedRole,
          elevatedSet.has(resolvedRole) ? 'Yes' : 'No',
          resolvedAct,
          resolvedSev,
          resolvedCat,
          entry.title,
          entry.description,
          entry.highlight ?? '',
        ]
          .map(escapeServerCsvCell)
          .join(',');
      });

      const csv = [headers.map(escapeServerCsvCell).join(','), ...rows].join('\r\n');
      const dateStamp = new Date().toISOString().slice(0, 10);
      const filename = `okkhor-admin-audit-log-${scope}-${dateStamp}.csv`;

      appendAudit({
        title: 'Audit Log Exported (CSV)',
        actor: req.adminAccount!.email,
        actorRole: req.adminAccount!.role,
        description: `downloaded ${records.length} ${scope === 'all' ? 'full archive' : 'filtered'} audit record${records.length === 1 ? '' : 's'} as`,
        highlight: filename,
        tone: 'tertiary',
        category: 'Security',
        severity: 'Elevated',
        actionType: 'Security',
      });

      res.json({
        csv,
        filename,
        exportedCount: records.length,
        rbac: buildRbacSnapshot(req.adminAccount),
      });
    }
  );

  // Mount Vite middleware in dev or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Okkhor server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Okkhor server:', err);
  process.exit(1);
});

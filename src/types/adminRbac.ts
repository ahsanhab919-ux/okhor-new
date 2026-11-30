import type { AuditLogEntry, ResourcePolicy, ResourcePolicyVisibility } from '../data/scholarOsData';

export type AdminRoleId =
  | 'Super Admin'
  | 'Admin'
  | 'Editor'
  | 'Reviewer'
  | 'Finance Manager';

export type AdminPermission =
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

export interface PermissionMeta {
  id: AdminPermission;
  label: string;
  description: string;
  category: 'Operations' | 'Finance' | 'Security';
}

export const ADMIN_PERMISSIONS_CATALOG: PermissionMeta[] = [
  {
    id: 'analytics:view',
    label: 'View Analytics',
    description: 'Access telemetry dashboards and archive readership insights',
    category: 'Operations',
  },
  {
    id: 'content:publish',
    label: 'Publish Content',
    description: 'Upload and publish monographs in Content Creator Studio',
    category: 'Operations',
  },
  {
    id: 'vault:manage',
    label: 'Manage Research Vault',
    description: 'Upload, reclassify, and archive protected datasets and files',
    category: 'Operations',
  },
  {
    id: 'tasks:view',
    label: 'View Delegated Tasks',
    description: 'Access assigned operational tasks and update task execution status',
    category: 'Operations',
  },
  {
    id: 'tasks:delegate',
    label: 'Delegate & Assign Tasks',
    description: 'Create operational tasks, assign across RBAC roles, and reassign workload',
    category: 'Operations',
  },
  {
    id: 'finance:view',
    label: 'View Revenue & Wallet',
    description: 'Inspect monetization reports and payout transaction history',
    category: 'Finance',
  },
  {
    id: 'finance:payout',
    label: 'Approve Payouts',
    description: 'Initiate withdrawals and manage institutional grant balances',
    category: 'Finance',
  },
  {
    id: 'users:manage',
    label: 'Manage Admin Accounts',
    description: 'Create staff logins, assign RBAC roles, and revoke access',
    category: 'Security',
  },
  {
    id: 'roles:manage',
    label: 'Configure RBAC & Policies',
    description: 'Modify role permission matrices and repository visibility rules',
    category: 'Security',
  },
  {
    id: 'audit:export',
    label: 'Export Audit Logs',
    description: 'Download full security event streams for compliance review',
    category: 'Security',
  },
];

export type AdminConsoleScreen =
  | 'admin-panel'
  | 'admin-users'
  | 'admin-scholars'
  | 'admin-content'
  | 'admin-bulk-upload'
  | 'admin-payments'
  | 'admin-analytics'
  | 'admin-communications'
  | 'admin-settings'
  | 'tasks'
  | 'permissions';

export const ADMIN_CONSOLE_REQUIRED_PERMISSION: Record<AdminConsoleScreen, AdminPermission> = {
  'admin-panel': 'analytics:view',
  'admin-users': 'users:manage',
  'admin-scholars': 'users:manage',
  'admin-content': 'content:publish',
  'admin-bulk-upload': 'vault:manage',
  'admin-payments': 'finance:view',
  'admin-analytics': 'analytics:view',
  'admin-communications': 'tasks:delegate',
  'admin-settings': 'roles:manage',
  tasks: 'tasks:view',
  permissions: 'users:manage',
};

export type AdminPanelScreen =
  | AdminConsoleScreen
  | 'analytics'
  | 'creator-studio'
  | 'repository'
  | 'revenue'
  | 'wallet';

export const ADMIN_SCREEN_REQUIRED_PERMISSION: Record<AdminPanelScreen, AdminPermission> = {
  ...ADMIN_CONSOLE_REQUIRED_PERMISSION,
  analytics: 'analytics:view',
  'creator-studio': 'content:publish',
  repository: 'vault:manage',
  revenue: 'finance:view',
  wallet: 'finance:view',
};

export type TaskPriority = 'Urgent' | 'High' | 'Normal' | 'Low';
export type TaskStatus = 'To Do' | 'In Progress' | 'In Review' | 'Completed';

export interface DelegatedTask {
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

export interface AdminRoleDefinition {
  id: AdminRoleId;
  description: string;
  locked: boolean;
  permissions: AdminPermission[];
}

export interface AdminAccountSummary {
  id: string;
  name: string;
  email: string;
  role: AdminRoleId;
  status: 'Active Now' | 'Idle (2h)' | 'Offline';
  online: boolean;
  initials: string;
  accentColor: string;
  hasPasswordAuth: boolean;
  isEnvPrimary?: boolean;
  createdAt: string;
}

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: AdminRoleId;
  permissions: AdminPermission[];
  initials: string;
}

export interface AdminAuthStatus {
  configured: boolean;
  needsBootstrap: boolean;
  envConfigured: boolean;
}

export interface AdminRbacSnapshot {
  roles: AdminRoleDefinition[];
  accounts: AdminAccountSummary[];
  policies: ResourcePolicy[];
  auditLogs: AuditLogEntry[];
  tasks: DelegatedTask[];
}

export interface PendingApprovalItem {
  id: string;
  title: string;
  requester: string;
  category: 'Scholar' | 'Curriculum' | 'Payout' | 'Policy';
  priority: 'critical' | 'normal' | 'low';
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

export interface PlatformLearner {
  id: string;
  name: string;
  email: string;
  initials: string;
  status: 'Active' | 'Suspended' | 'Pending';
  plan: 'Premium' | 'Free';
  role: 'Learner' | 'Researcher' | 'Moderator';
  lastActive: string;
}

export interface LoginAuditRecord {
  id: string;
  name: string;
  timeAgo: string;
  device: 'iOS' | 'macOS' | 'Linux' | 'Windows';
  ip: string;
  outcome: 'Success' | 'Failed';
  failCount?: number;
  ipLocked?: boolean;
}

export interface GovernanceScholar {
  id: string;
  name: string;
  initials: string;
  institution: string;
  discipline: string;
  status: 'Verified' | 'Pending';
  contribution: number;
  contributionDelta: string;
  publications: number;
  documents: string;
  recentChanges: { title: string; detail: string }[];
}

export interface GovernanceContentItem {
  id: string;
  title: string;
  banglaTitle?: string;
  formatMeta: string;
  category: 'Science' | 'Tech' | 'Business' | 'Humanities';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'General';
  status: 'Published' | 'Draft' | 'Pending Review' | 'Archived';
  author: string;
  authorInitials: string;
  modifiedDate: string;
  iconType: 'movie' | 'description' | 'graphic_eq' | 'dataset';
}

export interface BatchIngestionFile {
  id: string;
  fileName: string;
  type: 'Video' | 'Document' | 'Image' | 'Dataset';
  targetField: string;
  aiTags: string[];
  status: 'Ready' | 'Processing';
}

export interface PlatformTransaction {
  id: string;
  recipient: string;
  initials: string;
  maskedAccount: string;
  amount: number;
  securityStatus: 'SECURE' | 'ENCRYPTED' | 'PROCESSING';
  complianceNote?: string;
  dateLabel: string;
}

export interface BroadcastItem {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  time: string;
  audience: 'Global' | 'Scholars' | 'Subscribers';
  channel: 'in-app' | 'email';
  openRate: number;
  deliveredText: string;
  icon: string;
}

export interface PlatformSystemConfig {
  language: 'en' | 'bn';
  mfaEnabled: boolean;
  sessionTimeout: '15 Minutes' | '30 Minutes' | '1 Hour';
  rateLimit: '5k req/min' | '10k req/min' | '25k req/min';
  autoBackups: boolean;
  biometricsEnabled: boolean;
  gatewayKeyMasked: string;
  gatewayKeyRotatedAt: string;
}

export interface GovernanceSnapshot {
  approvals: PendingApprovalItem[];
  learners: PlatformLearner[];
  loginAudits: LoginAuditRecord[];
  scholars: GovernanceScholar[];
  contentItems: GovernanceContentItem[];
  batchFiles: BatchIngestionFile[];
  transactions: PlatformTransaction[];
  broadcasts: BroadcastItem[];
  systemConfig: PlatformSystemConfig;
}

export type { ResourcePolicyVisibility };

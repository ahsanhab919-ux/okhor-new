export type VaultPermissionLevel = 'Public' | 'Subscriber' | 'Private';
export type CollaboratorRole = 'Owner' | 'Editor' | 'Reviewer';
export type ResourcePolicyVisibility = 'PUBLIC' | 'SUBSCRIBER' | 'PRIVATE';

export interface VaultAsset {
  id: string;
  name: string;
  sizeLabel: string;
  metaLabel: string;
  kind: 'folder' | 'dataset' | 'archive' | 'audio' | 'paper';
  permission: VaultPermissionLevel;
  tags: string[];
  lastModified: string;
}

export type AuditLogCategory =
  | 'Access & RBAC'
  | 'Governance'
  | 'Finance & PII'
  | 'Content'
  | 'Security';

export type AuditLogSeverity = 'Critical' | 'Elevated' | 'Standard';

export type AuditActionType = 'Create' | 'Update' | 'Delete' | 'Approve' | 'Security';

export interface AuditLogEntry {
  id: string;
  title: string;
  actor: string;
  actorRole?: string;
  description: string;
  highlight?: string;
  timestamp: string;
  createdAt?: string;
  tone: 'primary' | 'tertiary' | 'error' | 'neutral';
  category?: AuditLogCategory;
  severity?: AuditLogSeverity;
  actionType?: AuditActionType;
}

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: CollaboratorRole;
  status: 'Active Now' | 'Idle (2h)' | 'Offline';
  online: boolean;
  initials: string;
  accentColor: string;
}

export interface ResourcePolicy {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  visibility: ResourcePolicyVisibility;
}

export interface WalletTransaction {
  id: string;
  date: string;
  time: string;
  type: 'Withdrawal' | 'Earning' | 'Refund';
  amount: number;
  status: 'Completed' | 'Pending' | 'Under Review';
  note?: string;
}

export interface PublishedAssetMetric {
  id: string;
  name: string;
  typeLabel: string;
  code: string;
  category: string;
  views: number;
  conversionRate: number;
  earnings: number;
}

export const INITIAL_VAULT_ASSETS: VaultAsset[] = [
  {
    id: 'vault-1',
    name: 'Bengal_Sanskrit_Manuscripts_01',
    sizeLabel: '1.4 GB',
    metaLabel: '128 items',
    kind: 'folder',
    permission: 'Subscriber',
    tags: ['Linguistics', 'V-Scan'],
    lastModified: '2h ago by @dr_alam',
  },
  {
    id: 'vault-2',
    name: 'Climate_Data_Coastal_23.csv',
    sizeLabel: '42 MB',
    metaLabel: 'Dataset',
    kind: 'dataset',
    permission: 'Public',
    tags: ['Environment'],
    lastModified: 'Dec 12, 2023',
  },
  {
    id: 'vault-3',
    name: 'Archaeology_Artifact_Photos.zip',
    sizeLabel: '8.2 GB',
    metaLabel: 'Archive',
    kind: 'archive',
    permission: 'Private',
    tags: ['Media', 'Confidential'],
    lastModified: 'Nov 28, 2023',
  },
  {
    id: 'vault-4',
    name: 'Oral_History_Session_4.mp3',
    sizeLabel: '115 MB',
    metaLabel: 'Audio',
    kind: 'audio',
    permission: 'Public',
    tags: ['Anthropology'],
    lastModified: 'Jan 05, 2024',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    title: 'Folder Permissions Updated',
    actor: '@dr_alam',
    description: 'changed Bengal_Sanskrit_Manuscripts to',
    highlight: 'Subscriber Only',
    timestamp: '14:02 UTC • 12 JAN',
    tone: 'primary',
  },
  {
    id: 'log-2',
    title: 'Access Attempt Denied',
    actor: 'Firewall Guard',
    description: 'Unauthorized IP (192.168.1.1) attempted to view',
    highlight: 'Confidential_Drafts',
    timestamp: '11:45 UTC • 12 JAN',
    tone: 'error',
  },
  {
    id: 'log-3',
    title: 'Version 4.2 Committed',
    actor: 'System Shell',
    description: 'Automated sync of raw telemetry data from',
    highlight: 'Arctic Base 04',
    timestamp: 'Yesterday • 23:10',
    tone: 'tertiary',
  },
  {
    id: 'log-4',
    title: 'Metadata Enrichment',
    actor: 'Indexer Pipeline',
    description: 'Tagged 450 new items in',
    highlight: 'Archive_Beta',
    timestamp: '09 JAN • 16:20',
    tone: 'neutral',
  },
];

export const INITIAL_COLLABORATORS: Collaborator[] = [
  {
    id: 'collab-1',
    name: 'Dr. Arnab Sen',
    email: 'arnab.sen@okkhor.org',
    role: 'Owner',
    status: 'Active Now',
    online: true,
    initials: 'AS',
    accentColor: '#4d8eff',
  },
  {
    id: 'collab-2',
    name: 'Sarah Mitchell',
    email: 's.mitchell@linguistics.edu',
    role: 'Editor',
    status: 'Idle (2h)',
    online: false,
    initials: 'SM',
    accentColor: '#df7412',
  },
  {
    id: 'collab-3',
    name: 'James Kowalski',
    email: 'j.kowalski@dev.io',
    role: 'Reviewer',
    status: 'Offline',
    online: false,
    initials: 'JK',
    accentColor: '#6366f1',
  },
];

export const INITIAL_RESOURCE_POLICIES: ResourcePolicy[] = [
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

export const INITIAL_WALLET_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'TX-W-7284***92',
    date: 'Oct 24, 2023',
    time: '14:22 PM',
    type: 'Withdrawal',
    amount: -1250.0,
    status: 'Completed',
    note: 'Chase Manhattan Bank •••• 8241',
  },
  {
    id: 'TX-E-1029***44',
    date: 'Oct 22, 2023',
    time: '09:15 AM',
    type: 'Earning',
    amount: 450.0,
    status: 'Completed',
    note: 'Premium Yearly Subscription',
  },
  {
    id: 'TX-W-9912***11',
    date: 'Oct 21, 2023',
    time: '16:45 PM',
    type: 'Withdrawal',
    amount: -2000.0,
    status: 'Pending',
    note: 'Express Bank Transfer',
  },
  {
    id: 'TX-R-4418***02',
    date: 'Oct 19, 2023',
    time: '11:05 AM',
    type: 'Refund',
    amount: -120.0,
    status: 'Under Review',
    note: 'Duplicate Dataset License',
  },
];

export const INITIAL_PUBLISHED_ASSET_METRICS: PublishedAssetMetric[] = [
  {
    id: 'metric-1',
    name: 'Deep RL for Smart Cities',
    typeLabel: 'Whitepaper',
    code: 'SC-882',
    category: 'AI RESEARCH',
    views: 12402,
    conversionRate: 4.2,
    earnings: 4120.0,
  },
  {
    id: 'metric-2',
    name: 'Advanced Matrix Calculus',
    typeLabel: 'Video Course',
    code: 'MA-102',
    category: 'EDUCATION',
    views: 8119,
    conversionRate: 12.1,
    earnings: 7890.5,
  },
  {
    id: 'metric-3',
    name: 'Global Weather Dataset v4',
    typeLabel: 'Data Repository',
    code: 'EN-401',
    category: 'ENVIRONMENT',
    views: 2504,
    conversionRate: 1.5,
    earnings: 1250.0,
  },
];

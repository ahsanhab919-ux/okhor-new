export type ScreenId =
  | 'landing'
  | 'episode-detail'
  | 'create-thread'
  | 'sign-in'
  | 'appearance-settings'
  | 'home'
  | 'profile'
  | 'archive'
  | 'settings'
  | 'create-account'
  | 'explore'
  | 'scholars'
  | 'community'
  | 'notifications'
  | 'repository'
  | 'creator-studio'
  | 'revenue'
  | 'analytics'
  | 'wallet'
  | 'permissions'
  | 'tasks'
  | 'admin-panel'
  | 'admin-users'
  | 'admin-scholars'
  | 'admin-content'
  | 'admin-bulk-upload'
  | 'admin-payments'
  | 'admin-analytics'
  | 'admin-communications'
  | 'admin-settings'
  | 'library';

export type TransitionType = 'push' | 'push_back' | 'slide_up' | 'none';

export type ThemeMode = 'dark' | 'light' | 'system';

export type PlayerMode = 'transcript' | 'video' | 'audio';

export interface Episode {
  id: string;
  episodeCode: string;
  title: string;
  subtitle?: string;
  discipline: string;
  category: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  rating: number;
  authors: string;
  scholarId: string;
  date: string;
  reads: string;
  image: string;
  isFeatured?: boolean;
  isFreeSample?: boolean;
  isLatest?: boolean;
  isExclusive?: boolean;
  isComingSoon?: boolean;
  releaseWindow?: string;
  summary: string;
  keyTakeaways: string[];
  sections: {
    id: string;
    heading: string;
    body: string;
    banglaNote?: string;
    citation?: string;
  }[];
  audioDurationSeconds: number;
}

export interface Scholar {
  id: string;
  name: string;
  role: string;
  institution: string;
  discipline: string;
  expertise: string[];
  bio: string;
  publications: number;
  citations: string;
  isFeatured?: boolean;
  badge?: string;
  image?: string;
  accentColor: string;
  initials: string;
}

export interface ThreadReply {
  id: string;
  author: string;
  authorRole: string;
  content: string;
  timestamp: string;
}

export interface CommunityThread {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  author: string;
  authorRole: string;
  authorBadge?: string;
  authorInitials: string;
  timestamp: string;
  likes: number;
  shares: number;
  isBangla?: boolean;
  replies: ThreadReply[];
}

export interface NotificationItem {
  id: string;
  group: 'Today' | 'Earlier This Week' | 'Archive Updates';
  type: 'publication' | 'reply' | 'milestone' | 'editorial' | 'scholar' | 'system';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  targetScreen: ScreenId;
  targetEpisodeId?: string;
  icon: string;
  accent: 'primary' | 'tertiary' | 'secondary';
}

export interface UserProfile {
  name: string;
  email: string;
  tier: 'FREE' | 'PRO';
  role: string;
  institution: string;
  avatarInitials: string;
  signedIn: boolean;
  bio: string;
  completedPathsCount: number;
  readingHours: number;
}

export interface AppSettings {
  theme: ThemeMode;
  fontScale: number; // 1 to 5 (maps to 14px - 18px)
  language: string;
  highContrast: boolean;
  screenReaderOptimized: boolean;
  emailDispatch: boolean;
  systemPush: boolean;
  weeklyRoundups: boolean;
  compactCards: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'warning';
}

export interface VideoBookmark {
  id: string;
  episodeId: string;
  timestampSeconds: number;
  chapterTitle: string;
  note: string;
  createdAt: string;
}

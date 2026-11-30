import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_SCHOLARS,
  INITIAL_THREADS,
  INITIAL_USER,
  EPISODES,
} from '../data/mockArchiveData';
import {
  AppSettings,
  CommunityThread,
  Episode,
  NotificationItem,
  PlayerMode,
  Scholar,
  ScreenId,
  ThemeMode,
  ToastMessage,
  TransitionType,
  UserProfile,
  VideoBookmark,
} from '../types/okkhor';
import {
  CachedArticleRecord,
  cacheArticleOffline,
  getAllCachedArticles,
  isIndexedDBSupported,
  removeCachedArticle,
} from '../utils/offlineArticleDb';
import {
  AuditLogEntry,
  Collaborator,
  CollaboratorRole,
  INITIAL_AUDIT_LOGS,
  INITIAL_COLLABORATORS,
  INITIAL_PUBLISHED_ASSET_METRICS,
  INITIAL_RESOURCE_POLICIES,
  INITIAL_VAULT_ASSETS,
  INITIAL_WALLET_TRANSACTIONS,
  PublishedAssetMetric,
  ResourcePolicy,
  ResourcePolicyVisibility,
  VaultAsset,
  VaultPermissionLevel,
  WalletTransaction,
} from '../data/scholarOsData';

const PERSISTENCE_STORAGE_KEY = 'okkhor-app-state-v1';

const VALID_SCREENS = new Set<ScreenId>([
  'landing',
  'episode-detail',
  'create-thread',
  'sign-in',
  'appearance-settings',
  'home',
  'profile',
  'archive',
  'settings',
  'create-account',
  'explore',
  'scholars',
  'community',
  'notifications',
  'repository',
  'creator-studio',
  'revenue',
  'analytics',
  'wallet',
  'permissions',
  'tasks',
  'admin-panel',
  'admin-users',
  'admin-scholars',
  'admin-content',
  'admin-bulk-upload',
  'admin-payments',
  'admin-analytics',
  'admin-communications',
  'admin-settings',
  'library',
]);

interface NavigationOptions {
  transition?: TransitionType;
  episodeId?: string;
  scholarId?: string;
  threadId?: string;
  filterQuery?: string;
}

interface PersistedAppState {
  savedEpisodeIds: string[];
  customQueueIds: string[];
  watchProgress: Record<string, number>;
  videoBookmarks: VideoBookmark[];
  scholars: Scholar[];
  threads: CommunityThread[];
  likedThreadIds: string[];
  notifications: NotificationItem[];
  user: UserProfile;
  settings: AppSettings;
  vaultAssets: VaultAsset[];
  auditLogs: AuditLogEntry[];
  permissionGuards: { subscriptionGating: boolean; ipWhitelisting: boolean };
  collaborators: Collaborator[];
  resourcePolicies: ResourcePolicy[];
  walletSummary: {
    availableBalance: number;
    pendingClearance: number;
    lifetimeEarnings: number;
  };
  walletTransactions: WalletTransaction[];
  publishedAssetMetrics: PublishedAssetMetric[];
  recentSearches: string[];
}

interface AppContextValue {
  currentScreen: ScreenId;
  transition: TransitionType;
  navigate: (screen: ScreenId, options?: NavigationOptions) => void;
  goBack: () => void;

  selectedEpisodeId: string;
  selectedEpisode: Episode;
  setSelectedEpisodeId: (id: string) => void;

  selectedScholarId: string;
  setSelectedScholarId: (id: string) => void;

  selectedThreadId: string | null;
  setSelectedThreadId: (id: string | null) => void;

  globalSearchOpen: boolean;
  globalSearchInitialQuery: string;
  openGlobalSearch: (initialQuery?: string) => void;
  closeGlobalSearch: () => void;
  toggleGlobalSearch: () => void;

  exploreInitialQuery: string;
  setExploreInitialQuery: (q: string) => void;
  recentSearches: string[];
  addSearchHistory: (query: string) => void;
  removeSearchHistoryItem: (query: string) => void;
  clearSearchHistory: () => void;

  episodes: Episode[];
  savedEpisodeIds: string[];
  toggleSaveEpisode: (id: string) => void;
  customQueueIds: string[];
  toggleQueueEpisode: (id: string) => void;
  clearCustomQueue: () => void;

  watchProgress: Record<string, number>;
  updateWatchProgress: (episodeId: string, seconds: number) => void;
  videoBookmarks: VideoBookmark[];
  addVideoBookmark: (input: {
    episodeId: string;
    timestampSeconds: number;
    chapterTitle: string;
    note: string;
  }) => void;
  removeVideoBookmark: (id: string) => void;

  cachedArticles: Record<string, CachedArticleRecord>;
  offlineDownloadProgress: Record<string, number>;
  isOnline: boolean;
  isOfflineStorageAvailable: boolean;
  cacheEpisodeForOffline: (episode: Episode) => Promise<void>;
  removeOfflineEpisode: (id: string) => Promise<void>;

  scholars: Scholar[];
  addScholar: (scholar: Omit<Scholar, 'id'>) => void;

  threads: CommunityThread[];
  addThread: (input: {
    title: string;
    category: string;
    body: string;
    tags: string[];
  }) => void;
  toggleLikeThread: (threadId: string) => void;
  likedThreadIds: string[];
  addReply: (threadId: string, content: string) => void;
  incrementShareThread: (threadId: string) => void;

  notifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  user: UserProfile;
  signIn: (email: string, name?: string) => void;
  createAccount: (name: string, email: string) => void;
  signOut: () => void;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  upgradeToPro: () => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setTheme: (theme: ThemeMode) => void;

  archiveRouteParams: {
    filter: string;
    q: string;
    difficulty: string;
    duration: string;
    offline: boolean;
    unwatched: boolean;
  };
  setArchiveRouteParams: (
    patch: Partial<{
      filter: string;
      q: string;
      difficulty: string;
      duration: string;
      offline: boolean;
      unwatched: boolean;
    }>
  ) => void;

  watchPartyRoomId: string | null;
  setWatchPartyRoomId: (roomId: string | null) => void;

  playerState: {
    open: boolean;
    mode: PlayerMode;
    episodeId: string;
    startTimeSeconds?: number;
    playlistIds?: string[];
    playlistLabel?: string;
    watchPartyRoomId?: string;
    companionTab?: 'transcript' | 'related' | 'party';
  };
  openPlayer: (
    mode: PlayerMode,
    episodeId?: string,
    startTimeSeconds?: number,
    playlistIds?: string[],
    playlistLabel?: string,
    playerOptions?: {
      watchPartyRoomId?: string;
      companionTab?: 'transcript' | 'related' | 'party';
    }
  ) => void;
  closePlayer: () => void;

  toasts: ToastMessage[];
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Scholar OS shared live state
  vaultAssets: VaultAsset[];
  addVaultAsset: (asset: Omit<VaultAsset, 'id' | 'lastModified'>) => void;
  updateVaultAssetPermission: (id: string, permission: VaultPermissionLevel) => void;
  deleteVaultAssets: (ids: string[]) => void;

  auditLogs: AuditLogEntry[];
  permissionGuards: { subscriptionGating: boolean; ipWhitelisting: boolean };
  togglePermissionGuard: (key: 'subscriptionGating' | 'ipWhitelisting') => void;

  collaborators: Collaborator[];
  inviteCollaborator: (email: string, role: CollaboratorRole) => void;
  updateCollaboratorRole: (id: string, role: CollaboratorRole) => void;
  removeCollaborator: (id: string) => void;

  resourcePolicies: ResourcePolicy[];
  updateResourcePolicyVisibility: (id: string, visibility: ResourcePolicyVisibility) => void;

  walletSummary: {
    availableBalance: number;
    pendingClearance: number;
    lifetimeEarnings: number;
  };
  walletTransactions: WalletTransaction[];
  requestPayout: (amount: number, method: 'Bank Transfer' | 'PayPal') => boolean;
  addWalletFunds: (amount: number) => void;

  publishedAssetMetrics: PublishedAssetMetric[];
  publishCreatorResearch: (input: {
    englishTitle: string;
    banglaTitle: string;
    abstractText: string;
    tags: string[];
    paidDownloads: boolean;
    priceUsd: number;
    visibility: VaultPermissionLevel;
    mediaSource: 'native' | 'youtube';
  }) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  fontScale: 3,
  language: 'English & বাংলা (Bilingual)',
  highContrast: false,
  screenReaderOptimized: false,
  emailDispatch: true,
  systemPush: true,
  weeklyRoundups: false,
  compactCards: false,
};

const INITIAL_WATCH_PROGRESS: Record<string, number> = {
  'ep-quantum-revolution': 248,
  'ep-decoding-vellum': 412,
  'ep-future-of-agi': 518,
  'ep-neuroplasticity-101': 195,
};

const INITIAL_VIDEO_BOOKMARKS: VideoBookmark[] = [
  {
    id: 'bm-1',
    episodeId: 'ep-quantum-revolution',
    timestampSeconds: 185,
    chapterTitle: 'Surface-Code Error Correction',
    note: 'Key comparison between logical qubit threshold and cryogenic dilution constraints.',
    createdAt: 'Saved earlier',
  },
  {
    id: 'bm-2',
    episodeId: 'ep-decoding-vellum',
    timestampSeconds: 342,
    chapterTitle: 'Multispectral Ink Recovery',
    note: 'UV fluorescence reveals marginalia glosses in early Eastern Nagari script.',
    createdAt: 'Saved earlier',
  },
];

function loadPersistedState(): Partial<PersistedAppState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PERSISTENCE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface ArchiveRouteParams {
  filter: string;
  q: string;
  difficulty: string;
  duration: string;
  offline: boolean;
  unwatched: boolean;
}

const DEFAULT_ARCHIVE_PARAMS: ArchiveRouteParams = {
  filter: 'All',
  q: '',
  difficulty: 'All',
  duration: 'All',
  offline: false,
  unwatched: false,
};

function parseRouteFromUrl(): {
  screen: ScreenId;
  episodeId?: string;
  scholarId?: string;
  partyRoomId?: string;
  archiveParams?: ArchiveRouteParams;
} {
  if (typeof window === 'undefined') {
    return { screen: 'landing' };
  }

  // 1. Parse hash route: #/screen-id?episode=...&scholar=...
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  if (rawHash) {
    const [rawScreen, rawQuery = ''] = rawHash.split('?');
    const candidate = rawScreen.trim() as ScreenId;
    if (VALID_SCREENS.has(candidate)) {
      const hashParams = new URLSearchParams(rawQuery);
      const ep = hashParams.get('episode');
      const scholar = hashParams.get('scholar');
      const party = hashParams.get('party');
      const archiveParams: ArchiveRouteParams | undefined =
        candidate === 'archive'
          ? {
              filter: hashParams.get('filter') || 'All',
              q: hashParams.get('q') || '',
              difficulty: hashParams.get('difficulty') || 'All',
              duration: hashParams.get('duration') || 'All',
              offline: hashParams.get('offline') === '1',
              unwatched: hashParams.get('unwatched') === '1',
            }
          : undefined;
      return {
        screen: candidate,
        episodeId: ep && EPISODES.some((item) => item.id === ep) ? ep : undefined,
        scholarId: scholar || undefined,
        partyRoomId: party || undefined,
        archiveParams,
      };
    }
  }

  // 2. Backwards compatibility with ?episode=... deep links
  const searchParams = new URLSearchParams(window.location.search);
  const epParam = searchParams.get('episode');
  if (epParam && EPISODES.some((ep) => ep.id === epParam)) {
    return {
      screen: 'episode-detail',
      episodeId: epParam,
    };
  }

  return { screen: 'landing' };
}

function buildHashUrl(
  screen: ScreenId,
  episodeId?: string,
  scholarId?: string,
  archiveParams?: ArchiveRouteParams
): string {
  const params = new URLSearchParams();
  if (screen === 'episode-detail' && episodeId) {
    params.set('episode', episodeId);
  } else if (screen === 'scholars' && scholarId) {
    params.set('scholar', scholarId);
  } else if (screen === 'archive' && archiveParams) {
    if (archiveParams.filter && archiveParams.filter !== 'All') {
      params.set('filter', archiveParams.filter);
    }
    if (archiveParams.q.trim()) {
      params.set('q', archiveParams.q.trim());
    }
    if (archiveParams.difficulty && archiveParams.difficulty !== 'All') {
      params.set('difficulty', archiveParams.difficulty);
    }
    if (archiveParams.duration && archiveParams.duration !== 'All') {
      params.set('duration', archiveParams.duration);
    }
    if (archiveParams.offline) {
      params.set('offline', '1');
    }
    if (archiveParams.unwatched) {
      params.set('unwatched', '1');
    }
  }
  const qs = params.toString();
  return `#/${screen}${qs ? `?${qs}` : ''}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersistedState(), []);
  const initialRoute = useMemo(() => parseRouteFromUrl(), []);

  const [history, setHistory] = useState<ScreenId[]>(() =>
    initialRoute.screen === 'landing' ? ['landing'] : ['landing', initialRoute.screen]
  );
  const [transition, setTransition] = useState<TransitionType>('none');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    initialRoute.episodeId ?? 'ep-decoding-vellum'
  );
  const [selectedScholarId, setSelectedScholarId] = useState<string>(
    initialRoute.scholarId ?? 'scholar-elena-rostova'
  );
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [globalSearchOpen, setGlobalSearchOpen] = useState<boolean>(false);
  const [globalSearchInitialQuery, setGlobalSearchInitialQuery] = useState<string>('');
  const [exploreInitialQuery, setExploreInitialQuery] = useState<string>('');
  const [watchPartyRoomId, setWatchPartyRoomId] = useState<string | null>(
    () => initialRoute.partyRoomId ?? null
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    Array.isArray(persisted.recentSearches)
      ? persisted.recentSearches
          .filter((item): item is string => typeof item === 'string' && item.trim().length >= 2)
          .slice(0, 10)
      : []
  );
  const [archiveRouteParams, setArchiveRouteParamsState] = useState<ArchiveRouteParams>(
    () => initialRoute.archiveParams ?? DEFAULT_ARCHIVE_PARAMS
  );
  const archiveRouteParamsRef = useRef(archiveRouteParams);
  archiveRouteParamsRef.current = archiveRouteParams;

  const [savedEpisodeIds, setSavedEpisodeIds] = useState<string[]>(
    () =>
      persisted.savedEpisodeIds ?? [
        'ep-quantum-revolution',
        'ep-decoding-vellum',
        'ep-crispr-mammalian',
      ]
  );
  const [customQueueIds, setCustomQueueIds] = useState<string[]>(
    () => persisted.customQueueIds ?? []
  );
  const [watchProgress, setWatchProgress] = useState<Record<string, number>>(
    () => persisted.watchProgress ?? INITIAL_WATCH_PROGRESS
  );
  const [videoBookmarks, setVideoBookmarks] = useState<VideoBookmark[]>(
    () => persisted.videoBookmarks ?? INITIAL_VIDEO_BOOKMARKS
  );
  const [scholars, setScholars] = useState<Scholar[]>(() => persisted.scholars ?? INITIAL_SCHOLARS);
  const [threads, setThreads] = useState<CommunityThread[]>(
    () => persisted.threads ?? INITIAL_THREADS
  );
  const [likedThreadIds, setLikedThreadIds] = useState<string[]>(
    () => persisted.likedThreadIds ?? ['thread-2']
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    () => persisted.notifications ?? INITIAL_NOTIFICATIONS
  );
  const [user, setUser] = useState<UserProfile>(() =>
    persisted.user ? { ...INITIAL_USER, ...persisted.user } : INITIAL_USER
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    persisted.settings ? { ...DEFAULT_SETTINGS, ...persisted.settings } : DEFAULT_SETTINGS
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [playerState, setPlayerState] = useState<{
    open: boolean;
    mode: PlayerMode;
    episodeId: string;
    startTimeSeconds?: number;
    playlistIds?: string[];
    playlistLabel?: string;
    watchPartyRoomId?: string;
    companionTab?: 'transcript' | 'related' | 'party';
  }>({
    open: false,
    mode: 'transcript',
    episodeId: 'ep-decoding-vellum',
  });
  const [cachedArticles, setCachedArticles] = useState<Record<string, CachedArticleRecord>>({});
  const [offlineDownloadProgress, setOfflineDownloadProgress] = useState<Record<string, number>>({});
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const isOfflineStorageAvailable = isIndexedDBSupported();

  // Scholar OS live state (hydrated from localStorage)
  const [vaultAssets, setVaultAssets] = useState<VaultAsset[]>(
    () => persisted.vaultAssets ?? INITIAL_VAULT_ASSETS
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    () => persisted.auditLogs ?? INITIAL_AUDIT_LOGS
  );
  const [permissionGuards, setPermissionGuards] = useState(
    () =>
      persisted.permissionGuards ?? {
        subscriptionGating: true,
        ipWhitelisting: false,
      }
  );
  const [collaborators, setCollaborators] = useState<Collaborator[]>(
    () => persisted.collaborators ?? INITIAL_COLLABORATORS
  );
  const [resourcePolicies, setResourcePolicies] = useState<ResourcePolicy[]>(
    () => persisted.resourcePolicies ?? INITIAL_RESOURCE_POLICIES
  );
  const [walletSummary, setWalletSummary] = useState(
    () =>
      persisted.walletSummary ?? {
        availableBalance: 12482.5,
        pendingClearance: 2840.0,
        lifetimeEarnings: 42105.0,
      }
  );
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>(
    () => persisted.walletTransactions ?? INITIAL_WALLET_TRANSACTIONS
  );
  const [publishedAssetMetrics, setPublishedAssetMetrics] = useState<PublishedAssetMetric[]>(
    () => persisted.publishedAssetMetrics ?? INITIAL_PUBLISHED_ASSET_METRICS
  );

  const currentScreen = history[history.length - 1] ?? 'landing';
  const currentEpisodeRef = useRef(selectedEpisodeId);
  const currentScholarRef = useRef(selectedScholarId);
  const currentScreenRef = useRef(currentScreen);

  useEffect(() => {
    currentEpisodeRef.current = selectedEpisodeId;
    currentScholarRef.current = selectedScholarId;
    currentScreenRef.current = currentScreen;
  }, [selectedEpisodeId, selectedScholarId, currentScreen]);

  // Persist complete app & Scholar OS state across reloads
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedAppState = {
        savedEpisodeIds,
        customQueueIds,
        watchProgress,
        videoBookmarks,
        scholars,
        threads,
        likedThreadIds,
        notifications,
        user,
        settings,
        vaultAssets,
        auditLogs,
        permissionGuards,
        collaborators,
        resourcePolicies,
        walletSummary,
        walletTransactions,
        publishedAssetMetrics,
        recentSearches,
      };
      window.localStorage.setItem(PERSISTENCE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors cleanly
    }
  }, [
    savedEpisodeIds,
    customQueueIds,
    watchProgress,
    videoBookmarks,
    scholars,
    threads,
    likedThreadIds,
    notifications,
    user,
    settings,
    vaultAssets,
    auditLogs,
    permissionGuards,
    collaborators,
    resourcePolicies,
    walletSummary,
    walletTransactions,
    publishedAssetMetrics,
    recentSearches,
  ]);

  // Initialize initial history state & sync browser Back/Forward + direct hash navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialUrl = buildHashUrl(
      initialRoute.screen,
      initialRoute.episodeId ?? currentEpisodeRef.current,
      initialRoute.scholarId ?? currentScholarRef.current,
      initialRoute.archiveParams ?? archiveRouteParamsRef.current
    );
    if (!window.location.hash) {
      try {
        window.history.replaceState(
          {
            screen: initialRoute.screen,
            episodeId: initialRoute.episodeId ?? currentEpisodeRef.current,
            scholarId: initialRoute.scholarId ?? currentScholarRef.current,
          },
          '',
          initialUrl
        );
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }

    const syncFromLocation = () => {
      const parsed = parseRouteFromUrl();
      if (parsed.episodeId) {
        setSelectedEpisodeId(parsed.episodeId);
      }
      if (parsed.scholarId) {
        setSelectedScholarId(parsed.scholarId);
      }
      if (parsed.screen === 'archive' && parsed.archiveParams) {
        setArchiveRouteParamsState(parsed.archiveParams);
      }
      setTransition('push_back');
      setHistory((prev) => {
        if (prev[prev.length - 1] === parsed.screen) return prev;
        return [...prev.slice(-19), parsed.screen];
      });
      if (parsed.screen !== 'archive') {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [initialRoute]);

  const setArchiveRouteParams = useCallback((patch: Partial<ArchiveRouteParams>) => {
    setArchiveRouteParamsState((prev) => {
      const next = { ...prev, ...patch };
      if (typeof window !== 'undefined' && currentScreenRef.current === 'archive') {
        const nextHash = buildHashUrl('archive', undefined, undefined, next);
        if (window.location.hash !== nextHash) {
          try {
            window.history.replaceState({ screen: 'archive' }, '', nextHash);
          } catch {
            // Ignore restricted history APIs
          }
        }
      }
      return next;
    });
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((screen: ScreenId, options?: NavigationOptions) => {
    const nextEpisodeId = options?.episodeId ?? currentEpisodeRef.current;
    const nextScholarId = options?.scholarId ?? currentScholarRef.current;

    if (options?.episodeId) {
      setSelectedEpisodeId(options.episodeId);
    }
    if (options?.scholarId) {
      setSelectedScholarId(options.scholarId);
    }
    if (options?.threadId !== undefined) {
      setSelectedThreadId(options.threadId);
    }
    if (options?.filterQuery !== undefined) {
      setExploreInitialQuery(options.filterQuery);
      const trimmedQuery = options.filterQuery.trim();
      if (trimmedQuery.length >= 2) {
        setRecentSearches((prev) => {
          const deduped = prev.filter((item) => item.toLowerCase() !== trimmedQuery.toLowerCase());
          return [trimmedQuery, ...deduped].slice(0, 10);
        });
      }
    }
    setTransition(options?.transition ?? 'none');

    const targetHash = buildHashUrl(
      screen,
      nextEpisodeId,
      nextScholarId,
      screen === 'archive' ? archiveRouteParamsRef.current : undefined
    );
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      try {
        window.history.pushState(
          { screen, episodeId: nextEpisodeId, scholarId: nextScholarId },
          '',
          targetHash
        );
      } catch {
        window.location.hash = targetHash;
      }
    }

    setHistory((prev) => {
      if (prev[prev.length - 1] === screen) return prev;
      return [...prev.slice(-19), screen];
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
      return;
    }
    setTransition('push_back');
    setHistory((prev) => {
      const next: ScreenId[] = prev.length > 1 ? prev.slice(0, -1) : ['landing'];
      const targetScreen: ScreenId = next[next.length - 1] ?? 'landing';
      if (typeof window !== 'undefined') {
        const targetHash = buildHashUrl(
          targetScreen,
          currentEpisodeRef.current,
          currentScholarRef.current
        );
        try {
          window.history.replaceState({ screen: targetScreen }, '', targetHash);
        } catch {
          // Ignore
        }
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const selectedEpisode = useMemo(() => {
    const cachedRecord = cachedArticles[selectedEpisodeId];
    if (!isOnline && cachedRecord) {
      return cachedRecord.episode;
    }
    return (
      EPISODES.find((ep) => ep.id === selectedEpisodeId) ??
      cachedRecord?.episode ??
      EPISODES[1] ??
      EPISODES[0]
    );
  }, [selectedEpisodeId, cachedArticles, isOnline]);

  useEffect(() => {
    let active = true;
    getAllCachedArticles()
      .then((records) => {
        if (!active) return;
        const map: Record<string, CachedArticleRecord> = {};
        for (const rec of records) {
          map[rec.id] = rec;
        }
        setCachedArticles(map);
      })
      .catch(() => {
        // Ignore IndexedDB hydration errors in restricted contexts
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const cacheEpisodeForOffline = useCallback(
    async (episode: Episode) => {
      setOfflineDownloadProgress((prev) => ({ ...prev, [episode.id]: 5 }));
      try {
        const record = await cacheArticleOffline(episode, (pct) => {
          setOfflineDownloadProgress((prev) => ({ ...prev, [episode.id]: pct }));
        });
        setCachedArticles((prev) => ({ ...prev, [record.id]: record }));
        showToast(
          `Downloaded ${episode.episodeCode} video & manuscript locally for offline viewing.`,
          'success'
        );
      } catch {
        showToast('Could not cache video and manuscript in browser IndexedDB storage.', 'warning');
      } finally {
        setOfflineDownloadProgress((prev) => {
          const next = { ...prev };
          delete next[episode.id];
          return next;
        });
      }
    },
    [showToast]
  );

  const removeOfflineEpisode = useCallback(
    async (id: string) => {
      try {
        await removeCachedArticle(id);
        setCachedArticles((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        showToast('Removed offline video & manuscript from local storage.', 'info');
      } catch {
        showToast('Could not remove offline copy from IndexedDB.', 'warning');
      }
    },
    [showToast]
  );

  const toggleSaveEpisode = useCallback(
    (id: string) => {
      setSavedEpisodeIds((prev) => {
        const exists = prev.includes(id);
        showToast(
          exists ? 'Removed from your Saved Library.' : 'Saved to your personal Okkhor Library.',
          exists ? 'info' : 'success'
        );
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
    },
    [showToast]
  );

  const toggleQueueEpisode = useCallback(
    (id: string) => {
      setCustomQueueIds((prev) => {
        const exists = prev.includes(id);
        showToast(
          exists ? 'Removed from your Up Next Queue.' : 'Added to your Up Next Queue.',
          exists ? 'info' : 'success'
        );
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
    },
    [showToast]
  );

  const clearCustomQueue = useCallback(() => {
    setCustomQueueIds([]);
    showToast('Cleared Up Next Queue.', 'info');
  }, [showToast]);

  const addSearchHistory = useCallback((query: string) => {
    const clean = query.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const deduped = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      return [clean, ...deduped].slice(0, 10);
    });
  }, []);

  const removeSearchHistoryItem = useCallback((query: string) => {
    setRecentSearches((prev) => prev.filter((item) => item.toLowerCase() !== query.toLowerCase()));
  }, []);

  const clearSearchHistory = useCallback(() => {
    setRecentSearches([]);
    showToast('Cleared recent search history.', 'info');
  }, [showToast]);

  const openGlobalSearch = useCallback((initialQuery?: string) => {
    if (typeof initialQuery === 'string') {
      setGlobalSearchInitialQuery(initialQuery);
    } else {
      setGlobalSearchInitialQuery('');
    }
    setGlobalSearchOpen(true);
  }, []);

  const closeGlobalSearch = useCallback(() => {
    setGlobalSearchOpen(false);
  }, []);

  const toggleGlobalSearch = useCallback(() => {
    setGlobalSearchOpen((prev) => {
      if (!prev) {
        setGlobalSearchInitialQuery('');
      }
      return !prev;
    });
  }, []);

  const updateWatchProgress = useCallback((episodeId: string, seconds: number) => {
    setWatchProgress((prev) => {
      const rounded = Math.max(0, Math.floor(seconds));
      if (prev[episodeId] === rounded) return prev;
      return { ...prev, [episodeId]: rounded };
    });
  }, []);

  const addVideoBookmark = useCallback(
    (input: {
      episodeId: string;
      timestampSeconds: number;
      chapterTitle: string;
      note: string;
    }) => {
      const cleanNote = input.note.trim() || `Bookmarked moment in ${input.chapterTitle}`;
      const newBm: VideoBookmark = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        episodeId: input.episodeId,
        timestampSeconds: Math.max(0, Math.floor(input.timestampSeconds)),
        chapterTitle: input.chapterTitle,
        note: cleanNote,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setVideoBookmarks((prev) => [newBm, ...prev]);
      showToast('Timestamped note saved to your Library.', 'success');
    },
    [showToast]
  );

  const removeVideoBookmark = useCallback(
    (id: string) => {
      setVideoBookmarks((prev) => prev.filter((item) => item.id !== id));
      showToast('Removed timestamped note.', 'info');
    },
    [showToast]
  );

  const addScholar = useCallback(
    (scholarInput: Omit<Scholar, 'id'>) => {
      const newScholar: Scholar = {
        ...scholarInput,
        id: `scholar-${Date.now()}`,
      };
      setScholars((prev) => [newScholar, ...prev]);
      showToast(`${scholarInput.name} added to the Scholars Directory.`, 'success');
    },
    [showToast]
  );

  const addThread = useCallback(
    (input: { title: string; category: string; body: string; tags: string[] }) => {
      const hasBangla = /[\u0980-\u09FF]/.test(input.title + input.body);
      const newThread: CommunityThread = {
        id: `thread-${Date.now()}`,
        title: input.title,
        excerpt: input.body.slice(0, 165) + (input.body.length > 165 ? '...' : ''),
        body: input.body,
        category: input.category,
        tags: input.tags.length > 0 ? input.tags : [input.category],
        author: user.name,
        authorRole: user.role,
        authorBadge: user.tier === 'PRO' ? 'PRO FELLOW' : 'LEARNER',
        authorInitials: user.avatarInitials,
        timestamp: 'Just now',
        likes: 1,
        shares: 0,
        isBangla: hasBangla,
        replies: [],
      };
      setThreads((prev) => [newThread, ...prev]);
      showToast('Discussion thread published to the Synced Community Hub.', 'success');
    },
    [user, showToast]
  );

  const toggleLikeThread = useCallback((threadId: string) => {
    setLikedThreadIds((prev) => {
      const liked = prev.includes(threadId);
      setThreads((curr) =>
        curr.map((t) =>
          t.id === threadId ? { ...t, likes: Math.max(0, t.likes + (liked ? -1 : 1)) } : t
        )
      );
      return liked ? prev.filter((id) => id !== threadId) : [...prev, threadId];
    });
  }, []);

  const addReply = useCallback(
    (threadId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                replies: [
                  ...t.replies,
                  {
                    id: `reply-${Date.now()}`,
                    author: user.name,
                    authorRole: user.role,
                    content: trimmed,
                    timestamp: 'Just now',
                  },
                ],
              }
            : t
        )
      );
      showToast('Peer annotation posted.', 'success');
    },
    [user, showToast]
  );

  const incrementShareThread = useCallback(
    (threadId: string) => {
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, shares: t.shares + 1 } : t))
      );
      showToast('Citation link copied to clipboard.', 'success');
    },
    [showToast]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All archival alerts marked as read.', 'success');
  }, [showToast]);

  const signIn = useCallback(
    (email: string, name?: string) => {
      const displayName =
        name ||
        email
          .split('@')[0]
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()) ||
        INITIAL_USER.name;
      const initials = displayName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setUser((prev) => ({
        ...prev,
        email: email || prev.email,
        name: name ? displayName : prev.signedIn ? prev.name : displayName,
        avatarInitials: initials || prev.avatarInitials,
        signedIn: true,
      }));
      showToast(`Signed in to Okkhor Archive as ${email || INITIAL_USER.email}.`, 'success');
    },
    [showToast]
  );

  const createAccount = useCallback(
    (name: string, email: string) => {
      const cleanName = name.trim() || 'Okkhor Scholar';
      const initials = cleanName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setUser({
        ...INITIAL_USER,
        name: cleanName,
        email: email.trim() || INITIAL_USER.email,
        avatarInitials: initials || 'OS',
        signedIn: true,
      });
      showToast(`Welcome to Okkhor, ${cleanName}!`, 'success');
    },
    [showToast]
  );

  const signOut = useCallback(() => {
    setUser((prev) => ({ ...prev, signedIn: false }));
    showToast('Session ended cleanly.', 'info');
  }, [showToast]);

  const updateUserProfile = useCallback((patch: Partial<UserProfile>) => {
    setUser((prev) => {
      const updated = { ...prev, ...patch };
      if (patch.name) {
        const initials = patch.name
          .trim()
          .split(' ')
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        if (initials) updated.avatarInitials = initials;
      }
      return updated;
    });
  }, []);

  const upgradeToPro = useCallback(() => {
    setUser((prev) => ({ ...prev, tier: 'PRO' }));
    showToast('Upgraded to Okkhor Pro Scholar Tier.', 'success');
  }, [showToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const openPlayer = useCallback(
    (
      mode: PlayerMode,
      episodeId?: string,
      startTimeSeconds?: number,
      playlistIds?: string[],
      playlistLabel?: string,
      playerOptions?: {
        watchPartyRoomId?: string;
        companionTab?: 'transcript' | 'related' | 'party';
      }
    ) => {
      if (playerOptions?.watchPartyRoomId) {
        setWatchPartyRoomId(playerOptions.watchPartyRoomId);
      }
      setPlayerState({
        open: true,
        mode,
        episodeId: episodeId ?? selectedEpisodeId,
        startTimeSeconds,
        playlistIds,
        playlistLabel,
        watchPartyRoomId: playerOptions?.watchPartyRoomId,
        companionTab: playerOptions?.companionTab,
      });
    },
    [selectedEpisodeId]
  );

  const closePlayer = useCallback(() => {
    setPlayerState((prev) => ({
      ...prev,
      open: false,
      startTimeSeconds: undefined,
      playlistIds: undefined,
      playlistLabel: undefined,
      watchPartyRoomId: undefined,
      companionTab: undefined,
    }));
  }, []);

  const appendAuditEntry = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setAuditLogs((prev) => [
        {
          ...entry,
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: `${timeStr} • TODAY`,
        },
        ...prev,
      ]);
    },
    []
  );

  const addVaultAsset = useCallback(
    (asset: Omit<VaultAsset, 'id' | 'lastModified'>) => {
      const created: VaultAsset = {
        ...asset,
        id: `vault-${Date.now()}`,
        lastModified: 'Just now by @you',
      };
      setVaultAssets((prev) => [created, ...prev]);
      appendAuditEntry({
        title: 'Secure Asset Uploaded',
        actor: user.name,
        description: `committed ${created.name} as`,
        highlight: created.permission,
        tone: 'primary',
      });
      showToast(`Uploaded "${created.name}" to Research Vault.`, 'success');
    },
    [appendAuditEntry, user.name, showToast]
  );

  const updateVaultAssetPermission = useCallback(
    (id: string, permission: VaultPermissionLevel) => {
      setVaultAssets((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          appendAuditEntry({
            title: 'Vault Permission Updated',
            actor: user.name,
            description: `set ${item.name} visibility to`,
            highlight: permission,
            tone: 'primary',
          });
          return { ...item, permission, lastModified: 'Just now' };
        })
      );
      showToast(`Updated asset permission to ${permission}.`, 'info');
    },
    [appendAuditEntry, user.name, showToast]
  );

  const deleteVaultAssets = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setVaultAssets((prev) => prev.filter((item) => !ids.includes(item.id)));
      appendAuditEntry({
        title: 'Vault Assets Archived',
        actor: user.name,
        description: `removed ${ids.length} item${ids.length === 1 ? '' : 's'} from`,
        highlight: 'RAW_DATASETS_2024',
        tone: 'error',
      });
      showToast(`Removed ${ids.length} selected asset${ids.length === 1 ? '' : 's'}.`, 'info');
    },
    [appendAuditEntry, user.name, showToast]
  );

  const togglePermissionGuard = useCallback(
    (key: 'subscriptionGating' | 'ipWhitelisting') => {
      setPermissionGuards((prev) => {
        const nextVal = !prev[key];
        const label = key === 'subscriptionGating' ? 'Subscription Gating' : 'IP Whitelisting';
        appendAuditEntry({
          title: 'Security Guard Changed',
          actor: user.name,
          description: `${nextVal ? 'enabled' : 'disabled'} global`,
          highlight: label,
          tone: 'tertiary',
        });
        showToast(`${label} ${nextVal ? 'enabled' : 'disabled'}.`, 'info');
        return { ...prev, [key]: nextVal };
      });
    },
    [appendAuditEntry, user.name, showToast]
  );

  const inviteCollaborator = useCallback(
    (email: string, role: CollaboratorRole) => {
      const cleanEmail = email.trim();
      if (!cleanEmail) return;
      const derivedName = cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const initials = derivedName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const newMember: Collaborator = {
        id: `collab-${Date.now()}`,
        name: derivedName || 'Invited Scholar',
        email: cleanEmail,
        role,
        status: 'Active Now',
        online: true,
        initials: initials || 'IS',
        accentColor: '#4d8eff',
      };
      setCollaborators((prev) => [newMember, ...prev]);
      appendAuditEntry({
        title: 'Collaborator Invited',
        actor: user.name,
        description: `granted ${role} permissions to`,
        highlight: cleanEmail,
        tone: 'tertiary',
      });
      showToast(`Invitation sent to ${cleanEmail} as ${role}.`, 'success');
    },
    [appendAuditEntry, user.name, showToast]
  );

  const updateCollaboratorRole = useCallback(
    (id: string, role: CollaboratorRole) => {
      setCollaborators((prev) =>
        prev.map((member) => {
          if (member.id !== id) return member;
          appendAuditEntry({
            title: 'Role Reassigned',
            actor: user.name,
            description: `updated ${member.name} to`,
            highlight: role,
            tone: 'primary',
          });
          return { ...member, role };
        })
      );
      showToast(`Collaborator role updated to ${role}.`, 'success');
    },
    [appendAuditEntry, user.name, showToast]
  );

  const removeCollaborator = useCallback(
    (id: string) => {
      setCollaborators((prev) => {
        const target = prev.find((m) => m.id === id);
        if (target) {
          appendAuditEntry({
            title: 'Collaborator Revoked',
            actor: user.name,
            description: `revoked repository access for`,
            highlight: target.name,
            tone: 'error',
          });
          showToast(`Removed ${target.name} from collaborators.`, 'info');
        }
        return prev.filter((m) => m.id !== id);
      });
    },
    [appendAuditEntry, user.name, showToast]
  );

  const updateResourcePolicyVisibility = useCallback(
    (id: string, visibility: ResourcePolicyVisibility) => {
      setResourcePolicies((prev) =>
        prev.map((policy) => {
          if (policy.id !== id) return policy;
          appendAuditEntry({
            title: 'Repository Visibility Changed',
            actor: user.name,
            description: `changed visibility of ${policy.title} to`,
            highlight: visibility,
            tone: 'primary',
          });
          if (policy.id === 'res-1') {
            const mapped: VaultPermissionLevel =
              visibility === 'PUBLIC'
                ? 'Public'
                : visibility === 'SUBSCRIBER'
                  ? 'Subscriber'
                  : 'Private';
            setVaultAssets((assets) =>
              assets.map((a) => (a.id === 'vault-1' ? { ...a, permission: mapped } : a))
            );
          }
          return { ...policy, visibility };
        })
      );
      showToast(`Repository access set to ${visibility}.`, 'success');
    },
    [appendAuditEntry, user.name, showToast]
  );

  const requestPayout = useCallback(
    (amount: number, method: 'Bank Transfer' | 'PayPal'): boolean => {
      if (!Number.isFinite(amount) || amount < 100) {
        showToast('Minimum withdrawal amount is $100.00.', 'warning');
        return false;
      }
      if (amount > walletSummary.availableBalance) {
        showToast('Requested amount exceeds available balance.', 'warning');
        return false;
      }
      const now = new Date();
      const txId = `TX-W-${Math.floor(1000 + Math.random() * 9000)}***${Math.floor(
        10 + Math.random() * 89
      )}`;
      const newTx: WalletTransaction = {
        id: txId,
        date: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'Withdrawal',
        amount: -amount,
        status: 'Pending',
        note: `${method} • Priority Transfer`,
      };
      setWalletSummary((prev) => ({
        ...prev,
        availableBalance: Number((prev.availableBalance - amount).toFixed(2)),
        pendingClearance: Number((prev.pendingClearance + amount).toFixed(2)),
      }));
      setWalletTransactions((prev) => [newTx, ...prev]);
      showToast(
        `Withdrawal of $${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} submitted via ${method}.`,
        'success'
      );
      return true;
    },
    [walletSummary.availableBalance, showToast]
  );

  const addWalletFunds = useCallback(
    (amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      const now = new Date();
      const txId = `TX-E-${Math.floor(1000 + Math.random() * 9000)}***${Math.floor(
        10 + Math.random() * 89
      )}`;
      setWalletSummary((prev) => ({
        ...prev,
        availableBalance: Number((prev.availableBalance + amount).toFixed(2)),
        lifetimeEarnings: Number((prev.lifetimeEarnings + amount).toFixed(2)),
      }));
      setWalletTransactions((prev) => [
        {
          id: txId,
          date: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
          time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'Earning',
          amount,
          status: 'Completed',
          note: 'Institutional Grant Deposit',
        },
        ...prev,
      ]);
      showToast(`Added $${amount.toFixed(2)} to your Scholar OS wallet.`, 'success');
    },
    [showToast]
  );

  const publishCreatorResearch = useCallback(
    (input: {
      englishTitle: string;
      banglaTitle: string;
      abstractText: string;
      tags: string[];
      paidDownloads: boolean;
      priceUsd: number;
      visibility: VaultPermissionLevel;
      mediaSource: 'native' | 'youtube';
    }) => {
      const cleanTitle = input.englishTitle.trim() || 'Untitled Research Monograph';
      const slugName = cleanTitle.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 32) + '.pdf';
      const newAsset: VaultAsset = {
        id: `vault-${Date.now()}`,
        name: slugName,
        sizeLabel: input.mediaSource === 'native' ? '14.2 MB' : 'Stream Link',
        metaLabel: input.paidDownloads ? `Paid ($${input.priceUsd.toFixed(2)})` : 'Open Research',
        kind: 'paper',
        permission: input.visibility,
        tags: input.tags.length > 0 ? input.tags.slice(0, 3) : ['Research'],
        lastModified: 'Just now by @you',
      };
      setVaultAssets((prev) => [newAsset, ...prev]);

      const newMetric: PublishedAssetMetric = {
        id: `metric-${Date.now()}`,
        name: cleanTitle,
        typeLabel: input.mediaSource === 'native' ? 'Research Package' : 'Video Lecture',
        code: `OK-${Math.floor(100 + Math.random() * 899)}`,
        category: (input.tags[0] || 'RESEARCH').toUpperCase(),
        views: 1,
        conversionRate: input.paidDownloads ? 8.5 : 0,
        earnings: 0,
      };
      setPublishedAssetMetrics((prev) => [newMetric, ...prev]);

      appendAuditEntry({
        title: 'Research Published via Studio',
        actor: user.name,
        description: `published "${cleanTitle}" with visibility`,
        highlight: input.visibility,
        tone: 'primary',
      });
      showToast(`Published "${cleanTitle}" to Research Vault & Revenue ledger.`, 'success');
    },
    [appendAuditEntry, user.name, showToast]
  );

  // Apply theme class, contrast, and typography scale globally on <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyDark = (isDark: boolean) => {
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (settings.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      applyDark(media.matches);
      const handler = (e: MediaQueryListEvent) => applyDark(e.matches);
      media.addEventListener('change', handler);
      return () => media.removeEventListener('change', handler);
    } else {
      applyDark(settings.theme === 'dark');
    }
  }, [settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    const fontPxMap: Record<number, string> = {
      1: '14px',
      2: '15px',
      3: '16px',
      4: '17px',
      5: '18px',
    };
    root.style.fontSize = fontPxMap[settings.fontScale] ?? '16px';
  }, [settings.highContrast, settings.fontScale]);

  const value: AppContextValue = {
    currentScreen,
    transition,
    navigate,
    goBack,
    selectedEpisodeId,
    selectedEpisode,
    setSelectedEpisodeId,
    selectedScholarId,
    setSelectedScholarId,
    selectedThreadId,
    setSelectedThreadId,
    globalSearchOpen,
    globalSearchInitialQuery,
    openGlobalSearch,
    closeGlobalSearch,
    toggleGlobalSearch,
    exploreInitialQuery,
    setExploreInitialQuery,
    recentSearches,
    addSearchHistory,
    removeSearchHistoryItem,
    clearSearchHistory,
    archiveRouteParams,
    setArchiveRouteParams,
    episodes: EPISODES,
    savedEpisodeIds,
    toggleSaveEpisode,
    customQueueIds,
    toggleQueueEpisode,
    clearCustomQueue,
    watchProgress,
    updateWatchProgress,
    videoBookmarks,
    addVideoBookmark,
    removeVideoBookmark,
    cachedArticles,
    offlineDownloadProgress,
    isOnline,
    isOfflineStorageAvailable,
    cacheEpisodeForOffline,
    removeOfflineEpisode,
    scholars,
    addScholar,
    threads,
    addThread,
    toggleLikeThread,
    likedThreadIds,
    addReply,
    incrementShareThread,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    user,
    signIn,
    createAccount,
    signOut,
    updateUserProfile,
    upgradeToPro,
    settings,
    updateSettings,
    setTheme,
    watchPartyRoomId,
    setWatchPartyRoomId,
    playerState,
    openPlayer,
    closePlayer,
    toasts,
    showToast,
    dismissToast,
    vaultAssets,
    addVaultAsset,
    updateVaultAssetPermission,
    deleteVaultAssets,
    auditLogs,
    permissionGuards,
    togglePermissionGuard,
    collaborators,
    inviteCollaborator,
    updateCollaboratorRole,
    removeCollaborator,
    resourcePolicies,
    updateResourcePolicyVisibility,
    walletSummary,
    walletTransactions,
    requestPayout,
    addWalletFunds,
    publishedAssetMetrics,
    publishCreatorResearch,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
} from '../types/okkhor';
import {
  CachedArticleRecord,
  cacheArticleOffline,
  getAllCachedArticles,
  isIndexedDBSupported,
  removeCachedArticle,
} from '../utils/offlineArticleDb';

interface NavigationOptions {
  transition?: TransitionType;
  episodeId?: string;
  scholarId?: string;
  filterQuery?: string;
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

  exploreInitialQuery: string;
  setExploreInitialQuery: (q: string) => void;

  episodes: Episode[];
  savedEpisodeIds: string[];
  toggleSaveEpisode: (id: string) => void;

  cachedArticles: Record<string, CachedArticleRecord>;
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

  playerState: {
    open: boolean;
    mode: PlayerMode;
    episodeId: string;
  };
  openPlayer: (mode: PlayerMode, episodeId?: string) => void;
  closePlayer: () => void;

  toasts: ToastMessage[];
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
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

function getInitialDeepLink(): { initialHistory: ScreenId[]; initialEpisodeId: string } {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const epParam = params.get('episode');
    if (epParam && EPISODES.some((ep) => ep.id === epParam)) {
      return {
        initialHistory: ['landing', 'episode-detail'],
        initialEpisodeId: epParam,
      };
    }
  }
  return {
    initialHistory: ['landing'],
    initialEpisodeId: 'ep-decoding-vellum',
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute = useMemo(() => getInitialDeepLink(), []);
  const [history, setHistory] = useState<ScreenId[]>(initialRoute.initialHistory);
  const [transition, setTransition] = useState<TransitionType>('none');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(initialRoute.initialEpisodeId);
  const [selectedScholarId, setSelectedScholarId] = useState<string>('scholar-elena-rostova');
  const [exploreInitialQuery, setExploreInitialQuery] = useState<string>('');

  const [savedEpisodeIds, setSavedEpisodeIds] = useState<string[]>([
    'ep-quantum-revolution',
    'ep-decoding-vellum',
    'ep-crispr-mammalian',
  ]);
  const [scholars, setScholars] = useState<Scholar[]>(INITIAL_SCHOLARS);
  const [threads, setThreads] = useState<CommunityThread[]>(INITIAL_THREADS);
  const [likedThreadIds, setLikedThreadIds] = useState<string[]>(['thread-2']);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [playerState, setPlayerState] = useState<{
    open: boolean;
    mode: PlayerMode;
    episodeId: string;
  }>({
    open: false,
    mode: 'transcript',
    episodeId: 'ep-decoding-vellum',
  });
  const [cachedArticles, setCachedArticles] = useState<Record<string, CachedArticleRecord>>({});
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const isOfflineStorageAvailable = isIndexedDBSupported();

  const currentScreen = history[history.length - 1] ?? 'landing';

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
    if (options?.episodeId) {
      setSelectedEpisodeId(options.episodeId);
    }
    if (options?.scholarId) {
      setSelectedScholarId(options.scholarId);
    }
    if (options?.filterQuery !== undefined) {
      setExploreInitialQuery(options.filterQuery);
    }
    setTransition(options?.transition ?? 'none');
    setHistory((prev) => {
      if (prev[prev.length - 1] === screen) return prev;
      return [...prev.slice(-19), screen];
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    setTransition('push_back');
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['landing']));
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
      try {
        const record = await cacheArticleOffline(episode);
        setCachedArticles((prev) => ({ ...prev, [record.id]: record }));
        showToast(
          `Cached ${episode.episodeCode} locally in IndexedDB for offline reading.`,
          'success'
        );
      } catch {
        showToast('Could not cache article in browser IndexedDB storage.', 'warning');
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
        showToast('Removed cached article from offline IndexedDB storage.', 'info');
      } catch {
        showToast('Could not remove cached article from IndexedDB.', 'warning');
      }
    },
    [showToast]
  );

  const toggleSaveEpisode = useCallback(
    (id: string) => {
      setSavedEpisodeIds((prev) => {
        const exists = prev.includes(id);
        showToast(
          exists ? 'Removed from your Saved Archive.' : 'Saved to your personal Okkhor Library.',
          exists ? 'info' : 'success'
        );
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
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
    (mode: PlayerMode, episodeId?: string) => {
      setPlayerState({
        open: true,
        mode,
        episodeId: episodeId ?? selectedEpisodeId,
      });
    },
    [selectedEpisodeId]
  );

  const closePlayer = useCallback(() => {
    setPlayerState((prev) => ({ ...prev, open: false }));
  }, []);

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
    exploreInitialQuery,
    setExploreInitialQuery,
    episodes: EPISODES,
    savedEpisodeIds,
    toggleSaveEpisode,
    cachedArticles,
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
    playerState,
    openPlayer,
    closePlayer,
    toasts,
    showToast,
    dismissToast,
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

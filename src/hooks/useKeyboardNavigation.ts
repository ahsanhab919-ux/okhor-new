import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types/okkhor';

export interface KeyboardShortcutItem {
  key: string;
  label: string;
  description: string;
  screen: ScreenId;
  icon: string;
  group: 'archive' | 'scholar-os' | 'admin';
}

export const KEYBOARD_NAVIGATION_SHORTCUTS: KeyboardShortcutItem[] = [
  {
    key: 'h',
    label: 'H',
    description: 'Home Dashboard',
    screen: 'home',
    icon: 'home',
    group: 'archive',
  },
  {
    key: 'e',
    label: 'E',
    description: 'Explore Archive',
    screen: 'explore',
    icon: 'explore',
    group: 'archive',
  },
  {
    key: 's',
    label: 'S',
    description: 'Settings',
    screen: 'settings',
    icon: 'settings',
    group: 'archive',
  },
  {
    key: 'a',
    label: 'A',
    description: 'Master Archive Library',
    screen: 'archive',
    icon: 'library_books',
    group: 'archive',
  },
  {
    key: 'c',
    label: 'C',
    description: 'Community Hub',
    screen: 'community',
    icon: 'forum',
    group: 'archive',
  },
  {
    key: 'd',
    label: 'D',
    description: 'Scholars Directory',
    screen: 'scholars',
    icon: 'school',
    group: 'archive',
  },
  {
    key: 'n',
    label: 'N',
    description: 'Notification Center',
    screen: 'notifications',
    icon: 'notifications',
    group: 'archive',
  },
  {
    key: 'p',
    label: 'P',
    description: 'Scholar Profile',
    screen: 'profile',
    icon: 'person',
    group: 'archive',
  },
  {
    key: 'l',
    label: 'L',
    description: 'Landing Page',
    screen: 'landing',
    icon: 'auto_stories',
    group: 'archive',
  },
  {
    key: 'b',
    label: 'B',
    description: 'Saved Library & Notes',
    screen: 'library',
    icon: 'bookmarks',
    group: 'archive',
  },
  {
    key: 'g',
    label: 'G',
    description: 'Scholar Analytics',
    screen: 'analytics',
    icon: 'dashboard',
    group: 'scholar-os',
  },
  {
    key: 'u',
    label: 'U',
    description: 'Content Creator Studio',
    screen: 'creator-studio',
    icon: 'video_library',
    group: 'scholar-os',
  },
  {
    key: 'v',
    label: 'V',
    description: 'Research Vault',
    screen: 'repository',
    icon: 'database',
    group: 'scholar-os',
  },
  {
    key: 'r',
    label: 'R',
    description: 'Revenue Command',
    screen: 'revenue',
    icon: 'payments',
    group: 'scholar-os',
  },
  {
    key: 'w',
    label: 'W',
    description: 'Wallet & Payouts',
    screen: 'wallet',
    icon: 'account_balance_wallet',
    group: 'scholar-os',
  },
  {
    key: 'i',
    label: 'I',
    description: 'Admin Overview',
    screen: 'admin-panel',
    icon: 'dashboard',
    group: 'admin',
  },
  {
    key: 'o',
    label: 'O',
    description: 'Operational Task Delegation',
    screen: 'tasks',
    icon: 'assignment_ind',
    group: 'admin',
  },
  {
    key: 'x',
    label: 'X',
    description: 'RBAC & Access Control',
    screen: 'permissions',
    icon: 'admin_panel_settings',
    group: 'admin',
  },
];

const SHORTCUT_SCREEN_MAP: Record<string, ScreenId> = Object.fromEntries(
  KEYBOARD_NAVIGATION_SHORTCUTS.map((item) => [item.key, item.screen])
);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"], [role="textbox"]'));
}

export interface UseKeyboardNavigationOptions {
  enabled?: boolean;
  isHelpOpen?: boolean;
  onToggleHelp?: () => void;
  onCloseHelp?: () => void;
}

export function useKeyboardNavigation(options: UseKeyboardNavigationOptions = {}): void {
  const { enabled = true, isHelpOpen = false, onToggleHelp, onCloseHelp } = options;
  const {
    currentScreen,
    navigate,
    playerState,
    closePlayer,
    globalSearchOpen,
    closeGlobalSearch,
  } = useApp();

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;

      // Handle Escape regardless of editable focus to close overlays cleanly
      if (event.key === 'Escape') {
        if (globalSearchOpen) {
          event.preventDefault();
          closeGlobalSearch();
          return;
        }
        if (isHelpOpen && onCloseHelp) {
          event.preventDefault();
          onCloseHelp();
          return;
        }
        if (playerState.open) {
          event.preventDefault();
          closePlayer();
        }
        return;
      }

      // Never trigger navigation while Global Search Overlay is open
      if (globalSearchOpen) return;

      // Never hijack browser/OS modifier shortcuts (Ctrl/Cmd/Alt)
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      // Never trigger navigation while typing inside inputs, textareas, or editable regions
      if (isEditableTarget(event.target)) return;

      // Toggle shortcuts help dialog with '?'
      if (event.key === '?' && onToggleHelp) {
        event.preventDefault();
        onToggleHelp();
        return;
      }

      // Ignore Shift+letter combos other than '?'
      if (event.shiftKey) return;

      // Never let global screen shortcuts hijack keys while the media player (video/audio) is active
      if (playerState.open && (playerState.mode === 'video' || playerState.mode === 'audio')) {
        return;
      }

      const normalizedKey = event.key.toLowerCase();
      const targetScreen = SHORTCUT_SCREEN_MAP[normalizedKey];

      if (!targetScreen) return;

      event.preventDefault();

      if (isHelpOpen && onCloseHelp) {
        onCloseHelp();
      }
      if (playerState.open) {
        closePlayer();
      }
      if (currentScreen !== targetScreen) {
        navigate(targetScreen, { transition: 'push' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    enabled,
    isHelpOpen,
    onToggleHelp,
    onCloseHelp,
    currentScreen,
    navigate,
    playerState.open,
    playerState.mode,
    closePlayer,
    globalSearchOpen,
    closeGlobalSearch,
  ]);
}

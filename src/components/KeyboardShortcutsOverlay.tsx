import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  KEYBOARD_NAVIGATION_SHORTCUTS,
  useKeyboardNavigation,
} from '../hooks/useKeyboardNavigation';

interface MediaShortcutItem {
  keys: string;
  description: string;
  icon: string;
}

const MEDIA_PLAYER_SHORTCUTS: MediaShortcutItem[] = [
  { keys: 'Space / K', description: 'Play or pause playback', icon: 'play_pause' },
  { keys: 'F', description: 'Toggle fullscreen cinema', icon: 'fullscreen' },
  { keys: 'M', description: 'Mute or unmute audio', icon: 'volume_off' },
  { keys: '← / →', description: 'Seek backward / forward 5s', icon: 'replay_5' },
  { keys: 'J / L', description: 'Jump backward / forward 10s', icon: 'forward_10' },
  { keys: '↑ / ↓', description: 'Volume up / down 10%', icon: 'volume_up' },
  { keys: '0 – 9', description: 'Jump to 0% – 90% of episode', icon: 'linear_scale' },
  { keys: 'Home / End', description: 'Jump to start or end', icon: 'skip_previous' },
  { keys: '< / >', description: 'Decrease / increase speed', icon: 'speed' },
  { keys: 'C', description: 'Cycle bilingual subtitles', icon: 'closed_caption' },
  { keys: 'B', description: 'Pin timestamped lecture note', icon: 'bookmark_add' },
  { keys: 'T', description: 'Toggle transcript drawer', icon: 'menu_book' },
  { keys: 'Shift + N / P', description: 'Next / previous episode', icon: 'skip_next' },
  { keys: 'Esc', description: 'Exit fullscreen or close player', icon: 'close_fullscreen' },
];

export const KeyboardShortcutsOverlay: React.FC = () => {
  const { currentScreen, navigate, playerState, openGlobalSearch } = useApp();
  const [helpOpen, setHelpOpen] = useState(false);

  const toggleHelp = useCallback(() => {
    setHelpOpen((prev) => !prev);
  }, []);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
  }, []);

  useEffect(() => {
    const onToggleEvent = () => {
      setHelpOpen((prev) => !prev);
    };
    window.addEventListener('okkhor:toggle-shortcuts', onToggleEvent);
    return () => {
      window.removeEventListener('okkhor:toggle-shortcuts', onToggleEvent);
    };
  }, []);

  useKeyboardNavigation({
    enabled: true,
    isHelpOpen: helpOpen,
    onToggleHelp: toggleHelp,
    onCloseHelp: closeHelp,
  });

  return (
    <>
      {/* Persistent desktop utility dock: Global Search (⌘K) + Shortcuts (?) */}
      <div className="fixed bottom-5 left-5 z-[110] hidden md:inline-flex items-center gap-2">
        <button
          type="button"
          onClick={() => openGlobalSearch()}
          aria-label="Open global search overlay"
          title="Search episodes, scholars & threads (⌘K or /)"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-high/95 border border-outline-variant/35 text-xs font-semibold text-on-surface hover:border-primary/60 shadow-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="material-symbols-outlined text-base text-primary">search</span>
          <span>Search</span>
          <kbd className="ml-0.5 px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/40 font-mono text-[10px] text-on-surface-variant">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={toggleHelp}
          aria-label="Keyboard navigation shortcuts"
          title="Keyboard shortcuts (?)"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-high/95 border border-outline-variant/35 text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:border-primary/50 shadow-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="material-symbols-outlined text-base text-primary">keyboard</span>
          <span>Shortcuts</span>
          <kbd className="ml-0.5 px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/40 font-mono text-[10px] text-on-surface">
            ?
          </kbd>
        </button>
      </div>

      {/* Keyboard Shortcuts Reference Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="keyboard-shortcuts-title"
          data-shortcuts-modal="true"
          onClick={closeHelp}
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-surface-container border border-outline-variant/40 shadow-2xl overflow-hidden animate-okkhor-fade-in"
          >
            <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/25 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-xl text-primary">keyboard</span>
                <div>
                  <h2
                    id="keyboard-shortcuts-title"
                    className="font-headline font-bold text-base text-on-surface"
                  >
                    Keyboard Shortcuts Reference
                  </h2>
                  <p className="text-[11px] text-on-surface-variant">
                    {playerState.open
                      ? 'Video & media player shortcuts are active while watching or listening'
                      : 'Press any key outside text inputs for instant playback or navigation'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeHelp}
                aria-label="Close keyboard shortcuts"
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="p-5 space-y-6 max-h-[72vh] overflow-y-auto custom-scrollbar">
              {/* Global Search & Command Overlay */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-primary px-1">
                  Global Search &amp; Discovery
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeHelp();
                      openGlobalSearch();
                    }}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border bg-surface-container-low border-outline-variant/25 text-on-surface hover:border-primary/40 hover:bg-surface-container-high text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-base text-primary shrink-0">
                        search
                      </span>
                      <span className="text-xs font-semibold truncate">
                        Search Episodes, Scholars &amp; Threads
                      </span>
                    </span>
                    <kbd className="px-2 py-0.5 rounded-md bg-surface-container border border-outline-variant/45 font-mono text-[11px] font-bold shrink-0">
                      ⌘K / Ctrl+K
                    </kbd>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeHelp();
                      openGlobalSearch();
                    }}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border bg-surface-container-low border-outline-variant/25 text-on-surface hover:border-primary/40 hover:bg-surface-container-high text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-base text-primary shrink-0">
                        manage_search
                      </span>
                      <span className="text-xs font-semibold truncate">
                        Quick Open Global Search
                      </span>
                    </span>
                    <kbd className="px-2 py-0.5 rounded-md bg-surface-container border border-outline-variant/45 font-mono text-[11px] font-bold shrink-0">
                      /
                    </kbd>
                  </button>
                </div>
              </div>

              {/* Video & Media Player Controls */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                    Video &amp; Media Controls
                  </p>
                  <span className="text-[10px] font-semibold text-on-surface-variant">
                    Active in Cinema &amp; Audio Player
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MEDIA_PLAYER_SHORTCUTS.map((item) => (
                    <div
                      key={item.keys}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border bg-surface-container-low border-outline-variant/25 text-on-surface"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="material-symbols-outlined text-base text-primary shrink-0">
                          {item.icon}
                        </span>
                        <span className="text-xs font-semibold truncate">{item.description}</span>
                      </span>
                      <kbd className="px-2 py-0.5 rounded-md bg-surface-container border border-outline-variant/45 font-mono text-[11px] font-bold shrink-0">
                        {item.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>

              {/* Screen Navigation Groups */}
              {(
                [
                  { id: 'archive', title: 'Reader Archive Navigation' },
                  { id: 'scholar-os', title: 'Okkhor Scholar OS (Creator Workspace)' },
                  { id: 'admin', title: 'Okkhor Admin Panel (Restricted)' },
                ] as const
              ).map((section) => {
                const items = KEYBOARD_NAVIGATION_SHORTCUTS.filter(
                  (item) => item.group === section.id
                );
                return (
                  <div key={section.id} className="space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant px-1">
                      {section.title}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {items.map((item) => {
                        const isActive = currentScreen === item.screen;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              closeHelp();
                              if (!isActive) {
                                navigate(item.screen, { transition: 'push' });
                              }
                            }}
                            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                              isActive
                                ? 'bg-primary/15 border-primary/40 text-primary'
                                : 'bg-surface-container-low border-outline-variant/25 text-on-surface hover:border-primary/40 hover:bg-surface-container-high'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span className="material-symbols-outlined text-base shrink-0">
                                {item.icon}
                              </span>
                              <span className="text-xs font-semibold truncate">
                                {item.description}
                              </span>
                            </span>
                            <kbd className="px-2 py-0.5 rounded-md bg-surface-container border border-outline-variant/45 font-mono text-xs font-bold shrink-0">
                              {item.label}
                            </kbd>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-6 py-3 bg-surface-container-low border-t border-outline-variant/20 flex items-center justify-between text-[11px] text-on-surface-variant">
              <span>
                Press <kbd className="px-1.5 py-0.5 rounded bg-surface-container font-mono">?</kbd> to toggle this menu
              </span>
              <span>
                Press <kbd className="px-1.5 py-0.5 rounded bg-surface-container font-mono">Esc</kbd> to close
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

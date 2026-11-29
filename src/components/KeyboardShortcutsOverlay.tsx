import React, { useCallback, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  KEYBOARD_NAVIGATION_SHORTCUTS,
  useKeyboardNavigation,
} from '../hooks/useKeyboardNavigation';

export const KeyboardShortcutsOverlay: React.FC = () => {
  const { currentScreen, navigate } = useApp();
  const [helpOpen, setHelpOpen] = useState(false);

  const toggleHelp = useCallback(() => {
    setHelpOpen((prev) => !prev);
  }, []);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
  }, []);

  useKeyboardNavigation({
    enabled: true,
    isHelpOpen: helpOpen,
    onToggleHelp: toggleHelp,
    onCloseHelp: closeHelp,
  });

  return (
    <>
      {/* Subtle desktop-only keyboard shortcut reference trigger */}
      <button
        type="button"
        onClick={toggleHelp}
        aria-label="Keyboard navigation shortcuts"
        title="Keyboard shortcuts (?)"
        className="fixed bottom-5 left-5 z-[110] hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-high/95 border border-outline-variant/35 text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:border-primary/50 shadow-lg transition-colors"
      >
        <span className="material-symbols-outlined text-base text-primary">keyboard</span>
        <span>Shortcuts</span>
        <kbd className="ml-0.5 px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/40 font-mono text-[10px] text-on-surface">
          ?
        </kbd>
      </button>

      {/* Keyboard Shortcuts Reference Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="keyboard-shortcuts-title"
          onClick={closeHelp}
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-surface-container border border-outline-variant/40 shadow-2xl overflow-hidden animate-okkhor-fade-in"
          >
            <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/25 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-xl text-primary">keyboard</span>
                <div>
                  <h2
                    id="keyboard-shortcuts-title"
                    className="font-headline font-bold text-base text-on-surface"
                  >
                    Keyboard Navigation Shortcuts
                  </h2>
                  <p className="text-[11px] text-on-surface-variant">
                    Press any key outside text inputs to jump directly to a screen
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

            <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {(
                [
                  { id: 'archive', title: 'Reader Archive' },
                  { id: 'scholar-os', title: 'Scholar OS' },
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

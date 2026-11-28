import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ThemeMode } from '../../types/okkhor';
import { ScholarAvatar } from '../ScholarAvatar';

export const AppearanceSettingsScreen: React.FC = () => {
  const { navigate, settings, updateSettings, setTheme, user, showToast } = useApp();
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(settings.theme);
  const [draftScale, setDraftScale] = useState<number>(settings.fontScale);
  const [draftLanguage, setDraftLanguage] = useState<string>(settings.language);
  const [draftHighContrast, setDraftHighContrast] = useState<boolean>(settings.highContrast);
  const [draftScreenReader, setDraftScreenReader] = useState<boolean>(
    settings.screenReaderOptimized
  );

  const previewTheme = (mode: ThemeMode) => {
    setDraftTheme(mode);
    setTheme(mode);
  };

  const previewScale = (scale: number) => {
    setDraftScale(scale);
    updateSettings({ fontScale: scale });
  };

  const handleApply = () => {
    updateSettings({
      theme: draftTheme,
      fontScale: draftScale,
      language: draftLanguage,
      highContrast: draftHighContrast,
      screenReaderOptimized: draftScreenReader,
    });
    showToast('Appearance and accessibility preferences applied.', 'success');
  };

  const handleDiscard = () => {
    setDraftTheme('dark');
    setDraftScale(3);
    setDraftHighContrast(false);
    setDraftScreenReader(false);
    updateSettings({
      theme: 'dark',
      fontScale: 3,
      highContrast: false,
      screenReaderOptimized: false,
    });
    showToast('Appearance restored to Illuminated Archive defaults.', 'info');
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col pb-20 lg:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <span
            onClick={() => navigate('archive', { transition: 'push_back' })}
            className="cursor-pointer text-xl font-extrabold font-headline tracking-tight text-on-surface"
          >
            Okkhor
          </span>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate('explore', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => navigate('archive', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              All Episodes
            </button>
            <button
              type="button"
              onClick={() => navigate('scholars', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              Scholars
            </button>
            <button
              type="button"
              onClick={() => navigate('community', { transition: 'none' })}
              className="hover:text-on-surface"
            >
              Forum
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('create-thread', { transition: 'slide_up' })}
            className="px-4 py-2 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">add</span>
            New Research
          </button>
          <button
            type="button"
            onClick={() => navigate('profile', { transition: 'push' })}
            aria-label="Open profile"
          >
            <ScholarAvatar name={user.name} initials={user.avatarInitials} size="sm" />
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1360px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-low/50 p-5 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
            Workspace Studio
          </p>
          <a
            href="#library"
            onClick={(e) => {
              e.preventDefault();
              navigate('explore', { transition: 'none' });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">auto_stories</span>
            <span>Library</span>
          </a>
          <a
            href="#archives"
            onClick={(e) => {
              e.preventDefault();
              navigate('archive', { transition: 'none' });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">inventory_2</span>
            <span>Archives</span>
          </a>
          <button
            type="button"
            onClick={() => navigate('explore', { transition: 'none' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">route</span>
            Pathways
          </button>
          <button
            type="button"
            onClick={() => navigate('settings', { transition: 'push' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">tune</span>
            Account Settings
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-10 space-y-8 min-w-0">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
              Reading Atmosphere
            </span>
            <h1 className="text-3xl font-extrabold font-headline mt-1">Appearance Settings</h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Customize archival contrast, daylight vs. nocturnal surfaces, and bilingual reading
              scale.
            </p>
          </div>

          {/* Theme Selection */}
          <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-4">
            <h2 className="font-headline font-bold text-lg">Theme Selection</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  id: 'dark' as ThemeMode,
                  label: 'Dark Mode',
                  desc: 'Obsidian study slate (#10141a) for nocturnal focus.',
                  icon: 'dark_mode',
                },
                {
                  id: 'light' as ThemeMode,
                  label: 'Light Mode',
                  desc: 'Archival daylight paper (#f4f6fb) with crisp ink.',
                  icon: 'light_mode',
                },
                {
                  id: 'system' as ThemeMode,
                  label: 'System Default',
                  desc: 'Automatically mirrors your OS display schedule.',
                  icon: 'devices',
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => previewTheme(t.id)}
                  className={`p-5 rounded-xl border text-left transition-all space-y-2 ${
                    draftTheme === t.id
                      ? 'bg-primary/15 border-primary shadow-md'
                      : 'bg-surface-container-low border-outline-variant/25 hover:border-outline'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="material-symbols-outlined text-xl text-primary">{t.icon}</span>
                    {draftTheme === t.id && (
                      <span className="material-symbols-outlined text-base text-primary">
                        check_circle
                      </span>
                    )}
                  </div>
                  <p className="font-headline font-bold text-sm">{t.label}</p>
                  <p className="text-xs text-on-surface-variant">{t.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Typography & Live Sample */}
          <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-lg">Typography &amp; Scale</h2>
              <span className="text-xs font-bold text-primary">Level {draftScale} / 5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={draftScale}
              onChange={(e) => previewScale(Number(e.target.value))}
              aria-label="Typography scale"
              className="w-full accent-primary cursor-pointer"
            />
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 space-y-2">
              <p className="text-xs uppercase tracking-widest text-tertiary font-bold">
                Live Manuscript Preview
              </p>
              <p className="text-sm text-on-surface leading-relaxed font-bangla">
                “Multispectral imaging recovers faded 11th-century annotations across medieval
                Bengal folios — প্রাচীন পাণ্ডুলিপির অক্ষর ও ধ্বনিতত্ত্ব।”
              </p>
            </div>
          </section>

          {/* Language & Accessibility */}
          <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-4">
            <h2 className="font-headline font-bold text-lg">
              Language &amp; Accessibility
            </h2>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-on-surface-variant">
                Language &amp; Localization
              </label>
              <select
                value={draftLanguage}
                onChange={(e) => setDraftLanguage(e.target.value)}
                className="w-full sm:w-80 px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface"
              >
                <option value="English & বাংলা (Bilingual)">English &amp; বাংলা (Bilingual)</option>
                <option value="English (Academic)">English (Academic)</option>
                <option value="বাংলা (প্রাথমিক)">বাংলা (প্রাথমিক)</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-low cursor-pointer">
              <div>
                <p className="text-sm font-semibold">High Contrast Mode</p>
                <p className="text-xs text-on-surface-variant">
                  Increases border visibility and surface contrast ratios.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draftHighContrast}
                onChange={(e) => {
                  setDraftHighContrast(e.target.checked);
                  updateSettings({ highContrast: e.target.checked });
                }}
                className="w-4 h-4 accent-primary"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-low cursor-pointer">
              <div>
                <p className="text-sm font-semibold">Screen Reader Optimization</p>
                <p className="text-xs text-on-surface-variant">
                  Announces Bangla transliterations and mathematical citation anchors clearly.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draftScreenReader}
                onChange={(e) => setDraftScreenReader(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
            </label>
          </section>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleDiscard}
              className="px-5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold"
            >
              Discard Changes
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow-lg shadow-primary/20"
            >
              Apply Settings
            </button>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-surface/95 backdrop-blur-md border-t border-outline-variant/25 h-16 px-4 flex items-center justify-around">
        <button
          type="button"
          onClick={() => navigate('home', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">home</span>
          <span className="text-[11px]">Home</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('explore', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">search</span>
          <span className="text-[11px]">Explore</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('archive', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">auto_stories</span>
          <span className="text-[11px]">Archive</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('profile', { transition: 'none' })}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-xl">person</span>
          <span className="text-[11px]">Profile</span>
        </button>
      </nav>
    </div>
  );
};

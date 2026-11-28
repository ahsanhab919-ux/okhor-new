import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

const CATEGORIES = ['Linguistics', 'History', 'Archaeology', 'Philosophy'];

export const CreateThreadScreen: React.FC = () => {
  const { navigate, addThread, goBack, showToast, unreadCount } = useApp();
  const [modalOpen, setModalOpen] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Linguistics');
  const [body, setBody] = useState('');
  const [tagsText, setTagsText] = useState('Paleography, Epigraphy');

  const insertFormat = (snippet: string) => {
    setBody((prev) => (prev ? `${prev} ${snippet}` : snippet));
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      showToast('Please enter both a thread title and discussion thesis.', 'warning');
      return;
    }
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    addThread({
      title: title.trim(),
      category,
      body: body.trim(),
      tags,
    });
    navigate('community', { transition: 'push_back' });
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col relative">
      {/* Header stays above modal backdrop per accessibility design */}
      <header className="sticky top-0 z-[110] h-16 bg-surface/95 backdrop-blur-md border-b border-outline-variant/25 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => navigate('archive', { transition: 'push_back' })}
            className="text-xl font-extrabold font-headline tracking-tight text-on-surface"
          >
            Okkhor
          </button>
          <nav className="flex items-center gap-5 text-sm font-medium text-on-surface-variant">
            <a
              href="#library"
              onClick={(e) => {
                e.preventDefault();
                navigate('explore', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              Library
            </a>
            <a
              href="#scholars"
              onClick={(e) => {
                e.preventDefault();
                navigate('scholars', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              Scholars
            </a>
            <a
              href="#archive"
              onClick={(e) => {
                e.preventDefault();
                navigate('archive', { transition: 'none' });
              }}
              className="hover:text-on-surface transition-colors"
            >
              Archive
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('notifications', { transition: 'push' })}
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-tertiary" />
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('profile', { transition: 'push' })}
            aria-label="Account profile"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </header>

      {/* Underlying Infinite Ledger & Philosophy Hall Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-outline-variant/20 bg-surface-container-low/60 p-5 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-outline px-2 mb-2">
            Infinite Ledger
          </p>
          <button
            type="button"
            onClick={() => navigate('explore', { transition: 'none' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">menu_book</span>
            Curricula
          </button>
          <button
            type="button"
            onClick={() => navigate('explore', { transition: 'none' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">auto_stories</span>
            Library
          </button>
          <button
            type="button"
            onClick={() => navigate('scholars', { transition: 'none' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">groups</span>
            Scholars
          </button>
          <button
            type="button"
            onClick={() => navigate('archive', { transition: 'none' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">inventory_2</span>
            Archive
          </button>
          <a
            href="#settings"
            onClick={(e) => {
              e.preventDefault();
              navigate('appearance-settings', { transition: 'push' });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-base">settings</span>
            Settings
          </a>
        </aside>

        <main className="flex-1 p-6 lg:p-10 space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-tertiary">
                Academic Forum
              </span>
              <h1 className="text-3xl font-extrabold font-headline mt-1">
                Infinite Ledger &amp; Study Halls
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow"
            >
              New Thread
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-surface-container border border-outline-variant/30 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Colloquium Room 04
              </span>
              <h2 className="font-headline font-bold text-xl">Philosophy Hall</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Open seminar investigating epistemic logic, quantum foundations, and classical South
                Asian Nyaya inference traditions.
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate('episode-detail', {
                    transition: 'push',
                    episodeId: 'ep-decoding-vellum',
                  })
                }
                className="px-5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/35 text-xs font-bold hover:bg-surface-container-highest flex items-center gap-2"
              >
                Enter Study
                <span className="material-symbols-outlined text-base text-primary">
                  arrow_forward
                </span>
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/25 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-widest text-tertiary">
                Philology Desk
              </span>
              <h2 className="font-headline font-bold text-xl">Vellum &amp; Epigraphy</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Collaborative transcription workspace for medieval Bengali, Sanskrit, and Prakrit
                digitized folios.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary/25"
              >
                Start Discussion
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Create Discussion Thread Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Create Discussion Thread"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-surface-container border border-outline-variant/40 shadow-2xl overflow-hidden animate-okkhor-slide-up">
            <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/25 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-tertiary">
                  Peer Contribution
                </span>
                <h2 className="font-headline font-bold text-lg text-on-surface">
                  Create Discussion Thread
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Dismiss modal"
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handlePublish} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Thread Title (English or বাংলা)
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Syntactic Shifts in 12th-Century Eastern Manuscripts"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary font-bangla"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Academic Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        category === cat
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-on-surface-variant">
                    Research Thesis &amp; Citations
                  </label>
                  <div className="flex items-center gap-1">
                    {[
                      { icon: 'format_bold', snippet: '**key point**', label: 'Bold' },
                      { icon: 'format_italic', snippet: '*emphasis*', label: 'Italic' },
                      { icon: 'format_quote', snippet: '> Folio Citation: ', label: 'Quote' },
                      { icon: 'code', snippet: '`[Ep. 802-B]`', label: 'Citation Code' },
                    ].map((tool) => (
                      <button
                        key={tool.icon}
                        type="button"
                        title={tool.label}
                        onClick={() => insertFormat(tool.snippet)}
                        className="p-1.5 rounded bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-base">{tool.icon}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={5}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Present your observation, paleographic evidence, or mathematical conjecture..."
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant/35 text-sm text-on-surface focus:outline-none focus:border-primary font-bangla"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Keywords (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/35 text-xs text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    goBack();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-surface-container-high text-xs font-bold text-on-surface-variant hover:text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-xs font-bold shadow-lg shadow-primary/20"
                >
                  Post Discussion
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

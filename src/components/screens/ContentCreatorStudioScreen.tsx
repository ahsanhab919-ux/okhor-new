import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../data/mockArchiveData';
import { VaultPermissionLevel } from '../../data/scholarOsData';
import { ScholarOsShell } from '../ScholarOsShell';
import { SmartImage } from '../SmartImage';

interface DownloadableAttachment {
  id: string;
  filename: string;
  size: string;
  paid: boolean;
  priceLabel: string;
}

const INITIAL_ATTACHMENTS: DownloadableAttachment[] = [
  {
    id: 'att-1',
    filename: 'Main_Paper_Final.pdf',
    size: '6.4 MB',
    paid: true,
    priceLabel: '$25.00',
  },
  {
    id: 'att-2',
    filename: 'Simulation_Data_Set.csv',
    size: '18.2 MB',
    paid: false,
    priceLabel: 'Free',
  },
];

export const ContentCreatorStudioScreen: React.FC = () => {
  const { publishCreatorResearch, navigate, showToast, user } = useApp();

  const [mediaSource, setMediaSource] = useState<'native' | 'youtube'>('native');
  const [selectedFileName, setSelectedFileName] = useState<string>('Quantum_Entanglement_Lecture_4K.mp4');
  const [youtubeUrl, setYoutubeUrl] = useState<string>('');

  const [englishTitle, setEnglishTitle] = useState<string>(
    'Quantum Phonetics & Historical Bengali Script Reconstruction'
  );
  const [banglaTitle, setBanglaTitle] = useState<string>(
    'কোয়ান্টাম ধ্বনিতত্ত্ব ও প্রাচীন বাংলা লিপির পুনর্গঠন'
  );
  const [abstractText, setAbstractText] = useState<string>(
    'A multidisciplinary monograph combining multispectral palm-leaf imaging with neural acoustic models to reconstruct early medieval Eastern Nagari vowel shifts.'
  );
  const [tags, setTags] = useState<string[]>(['Quantum Computing', 'Linguistics', 'Peer Reviewed']);
  const [tagInput, setTagInput] = useState<string>('');
  const [addingTag, setAddingTag] = useState<boolean>(false);

  const [attachments, setAttachments] = useState<DownloadableAttachment[]>(INITIAL_ATTACHMENTS);
  const [addingAttachment, setAddingAttachment] = useState<boolean>(false);
  const [newAttachmentName, setNewAttachmentName] = useState<string>('');
  const [newAttachmentPaid, setNewAttachmentPaid] = useState<boolean>(false);

  const [paidDownloads, setPaidDownloads] = useState<boolean>(true);
  const [priceUsd, setPriceUsd] = useState<number>(25);
  const [visibility, setVisibility] = useState<VaultPermissionLevel>('Public');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const estimatedCreatorNet = paidDownloads ? (priceUsd * 0.85).toFixed(2) : '0.00';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFileName(file.name);
      showToast(`Attached "${file.name}" for AES-256 upload.`, 'info');
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    if (!tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setTagInput('');
    setAddingTag(false);
  };

  const handleRemoveTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleAddAttachment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAttachmentName.trim();
    if (!trimmed) return;
    setAttachments((prev) => [
      ...prev,
      {
        id: `att-${Date.now()}`,
        filename: trimmed,
        size: '4.1 MB',
        paid: newAttachmentPaid,
        priceLabel: newAttachmentPaid ? `$${priceUsd.toFixed(2)}` : 'Free',
      },
    ]);
    setNewAttachmentName('');
    setNewAttachmentPaid(false);
    setAddingAttachment(false);
    showToast(`Attached ${trimmed} to research bundle.`, 'success');
  };

  const handleDiscard = () => {
    setEnglishTitle('');
    setBanglaTitle('');
    setAbstractText('');
    showToast('Draft discarded.', 'info');
    navigate('repository', { transition: 'push_back' });
  };

  const handlePublish = () => {
    if (!englishTitle.trim()) {
      showToast('Please enter a research title before publishing.', 'warning');
      return;
    }
    publishCreatorResearch({
      englishTitle,
      banglaTitle,
      abstractText,
      tags,
      paidDownloads,
      priceUsd: paidDownloads ? priceUsd : 0,
      visibility,
      mediaSource,
    });
    navigate('repository', { transition: 'push' });
  };

  return (
    <ScholarOsShell
      activeScreen="creator-studio"
      sidebarTitle="Okkhor Scholar"
      sidebarSubtitle="Enterprise Creator"
      sidebarIcon="terminal"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-sm">lock</span>
              Secure Vault
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              AES-256 Encryption Active
            </span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Publish New Research
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Package bilingual manuscripts, primary lectures, and verifiable research datasets.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDiscard}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Discard Draft
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-lg shadow-primary/20 hover:opacity-95 active:scale-[0.98] transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">publish</span>
            <span>Review &amp; Finalize</span>
          </button>
        </div>
      </div>

      {/* 12-Col Studio Bento Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Columns */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* Core Media Asset */}
          <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Core Media Asset
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Upload primary 4K lecture, audio symposium, or bind an unlisted stream
                </p>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-surface-container-high border border-outline-variant/20">
                <button
                  type="button"
                  onClick={() => setMediaSource('native')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mediaSource === 'native'
                      ? 'bg-primary text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Native Upload
                </button>
                <button
                  type="button"
                  onClick={() => setMediaSource('youtube')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mediaSource === 'youtube'
                      ? 'bg-primary text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  YouTube Link
                </button>
              </div>
            </div>

            {mediaSource === 'native' ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-outline-variant/35 hover:border-primary/60 rounded-2xl p-6 sm:p-8 text-center cursor-pointer bg-surface-container-lowest/40 transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*,audio/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary mx-auto mb-3 flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">cloud_upload</span>
                </div>
                <div className="font-headline font-bold text-sm text-on-surface">
                  Drop encrypted lecture or click to browse
                </div>
                <p className="text-xs text-on-surface-variant mt-1">
                  Supports MP4, MOV, WAV, FLAC, or PDF up to 10 GB
                </p>
                {selectedFileName && (
                  <div className="inline-flex items-center gap-2 mt-4 px-3.5 py-1.5 rounded-xl bg-primary/15 text-primary text-xs font-bold">
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    <span>{selectedFileName}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                  Unlisted YouTube or Institutional Stream URL
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined text-lg text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2">
                    link
                  </span>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Bilingual Research Metadata */}
          <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-base text-on-surface">
                Research Metadata
              </h2>
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                EN + বাংলা Bilingual
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                  English Research Title
                </label>
                <input
                  type="text"
                  value={englishTitle}
                  onChange={(e) => setEnglishTitle(e.target.value)}
                  placeholder="Enter research paper or lecture title..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1.5 font-bangla">
                  গবেষণার শিরোনাম (Bangla Title)
                </label>
                <input
                  type="text"
                  value={banglaTitle}
                  onChange={(e) => setBanglaTitle(e.target.value)}
                  placeholder="বাংলা শিরোনাম লিখুন..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-bangla text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Executive Abstract &amp; Methodology
              </label>
              <textarea
                rows={4}
                value={abstractText}
                onChange={(e) => setAbstractText(e.target.value)}
                placeholder="Summarize core findings, citations, and dataset methodology..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-2">
                Taxonomy &amp; Subject Tags
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary/15 text-primary text-xs font-semibold border border-primary/25"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-sm leading-none">close</span>
                    </button>
                  </span>
                ))}

                {addingTag ? (
                  <form onSubmit={handleAddTag} className="inline-flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="Tag name..."
                      className="w-32 px-2.5 py-1 rounded-lg bg-surface-container-high border border-primary text-xs text-on-surface focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-lg bg-primary text-on-primary-container text-xs font-bold"
                    >
                      Add
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingTag(true)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-surface-container-high border border-dashed border-outline-variant/40 text-xs font-semibold text-on-surface-variant hover:text-primary hover:border-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">add</span>
                    <span>Add Tag</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Downloadable Research Assets */}
          <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Downloadable Research Assets
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Attach companion PDFs, replication scripts, and CSV corpora
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingAttachment((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-primary hover:bg-primary/10 transition-colors flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-base">attach_file</span>
                <span>Add New File</span>
              </button>
            </div>

            {addingAttachment && (
              <form
                onSubmit={handleAddAttachment}
                className="mb-4 p-3.5 rounded-xl bg-surface-container-high/80 border border-primary/25 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              >
                <input
                  type="text"
                  value={newAttachmentName}
                  onChange={(e) => setNewAttachmentName(e.target.value)}
                  placeholder="e.g., Appendix_B_Codebook.zip"
                  className="flex-1 px-3 py-2 rounded-lg bg-surface border border-outline-variant/25 text-xs text-on-surface focus:outline-none focus:border-primary"
                />
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface-variant px-2">
                  <input
                    type="checkbox"
                    checked={newAttachmentPaid}
                    onChange={(e) => setNewAttachmentPaid(e.target.checked)}
                    className="accent-primary"
                  />
                  Paid Bundle Item
                </label>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-primary text-on-primary-container text-xs font-bold"
                >
                  Attach
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-container-high/60 border border-outline-variant/15"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">
                        {att.filename.endsWith('.csv') ? 'table_chart' : 'picture_as_pdf'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-on-surface truncate">
                        {att.filename}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">{att.size}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                        att.paid
                          ? 'bg-tertiary/15 text-tertiary'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      {att.paid ? `Paid • ${att.priceLabel}` : 'Free'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                      }
                      aria-label={`Remove ${att.filename}`}
                      className="p-1 text-on-surface-variant hover:text-error"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Monetization, Visibility, Live Preview */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          {/* Pricing & Monetization */}
          <section className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-base text-on-surface">
                Pricing &amp; Monetization
              </h2>
              <span className="material-symbols-outlined text-tertiary">monetization_on</span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-high/60 border border-outline-variant/15">
              <div>
                <div className="text-sm font-bold text-on-surface">Allow Paid Downloads</div>
                <div className="text-[11px] text-on-surface-variant">
                  Institutional &amp; scholar licensing
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={paidDownloads}
                onClick={() => setPaidDownloads((v) => !v)}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  paidDownloads ? 'bg-primary' : 'bg-outline-variant/50'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-surface shadow transition-transform ${
                    paidDownloads ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {paidDownloads && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                    Asset Bundle Price (USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-on-surface-variant">
                      $
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      step={1}
                      value={priceUsd}
                      onChange={(e) => setPriceUsd(Math.max(1, Number(e.target.value) || 0))}
                      className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Creator Net (85%)
                    </div>
                    <div className="text-xs text-on-surface-variant">Per verified license</div>
                  </div>
                  <div className="font-headline text-xl font-extrabold text-emerald-400">
                    ${estimatedCreatorNet}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Visibility & Access */}
          <section className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-3">
            <h2 className="font-headline font-bold text-base text-on-surface">
              Visibility &amp; Access
            </h2>
            {(
              [
                {
                  value: 'Public' as VaultPermissionLevel,
                  title: 'Public Peer Review',
                  desc: 'Indexed in Master Archive & open citation search',
                  icon: 'public',
                },
                {
                  value: 'Subscriber' as VaultPermissionLevel,
                  title: 'Organization Only',
                  desc: 'Restricted to Pro Scholars & campus subscribers',
                  icon: 'apartment',
                },
                {
                  value: 'Private' as VaultPermissionLevel,
                  title: 'Private Archive',
                  desc: 'Encrypted vault draft visible only to collaborators',
                  icon: 'lock',
                },
              ] as const
            ).map((opt) => {
              const active = visibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setVisibility(opt.value)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                    active
                      ? 'bg-primary/10 border-primary/50'
                      : 'bg-surface-container-high/50 border-outline-variant/20 hover:border-outline-variant/40'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-lg mt-0.5 ${
                      active ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {opt.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-on-surface">{opt.title}</div>
                    <div className="text-[11px] text-on-surface-variant mt-0.5">{opt.desc}</div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 mt-0.5 shrink-0 ${
                      active ? 'border-primary bg-primary' : 'border-outline-variant'
                    }`}
                  />
                </button>
              );
            })}
          </section>

          {/* Live Repository Preview Card */}
          <section className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Repository Preview
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-primary/15 text-primary uppercase">
                {visibility}
              </span>
            </div>
            <div className="rounded-xl overflow-hidden border border-outline-variant/20 bg-surface-container-lowest">
              <div className="relative h-32">
                <SmartImage
                  src={IMAGES.quantum}
                  alt="Research Preview Cover"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/60 text-white backdrop-blur-sm">
                    {mediaSource === 'native' ? '4K Lecture + PDF' : 'Stream Package'}
                  </span>
                  <span className="text-xs font-extrabold text-amber-300">
                    {paidDownloads ? `$${priceUsd.toFixed(2)}` : 'Open Access'}
                  </span>
                </div>
              </div>
              <div className="p-3.5">
                <div className="font-headline font-bold text-sm text-on-surface line-clamp-2">
                  {englishTitle.trim() || 'Untitled Research Monograph'}
                </div>
                {banglaTitle.trim() && (
                  <div className="font-bangla text-xs text-primary mt-1 line-clamp-1">
                    {banglaTitle}
                  </div>
                )}
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-outline-variant/15 text-[11px] text-on-surface-variant">
                  <span>{user.name}</span>
                  <span>{attachments.length} files</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </ScholarOsShell>
  );
};

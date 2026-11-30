import { ChangeEvent, useRef, useState } from 'react';
import { ASSETS } from '../data/initialData';
import { ContentItem, ScreenId, TransitionType } from '../types';
import { ScholarShell } from '../components/layout/ScholarShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface ContentCreatorStudioScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  onPublishResearch: (newItem: ContentItem) => void;
}

interface AttachedAsset {
  id: string;
  name: string;
  meta: string;
  access: string;
  icon: 'picture_as_pdf' | 'dataset';
}

export function ContentCreatorStudioScreen({
  onNavigate,
  onNotify,
  onPublishResearch,
}: ContentCreatorStudioScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadMode, setUploadMode] = useState<'native' | 'youtube'>('native');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [englishTitle, setEnglishTitle] = useState('Quantum State Transitions in Graphene Layers');
  const [banglaTitle, setBanglaTitle] = useState('গ্রাফিন স্তরে কোয়ান্টাম অবস্থার রূপান্তর');
  const [abstract, setAbstract] = useState(
    'Empirical investigation of Dirac cone band-gap modulation under variable magnetic flux across bilayer graphene lattices.',
  );
  const [tags, setTags] = useState<string[]>(['Physics', 'Quantum Computing']);
  const [addingTag, setAddingTag] = useState(false);
  const [newTagText, setNewTagText] = useState('');

  const [assets, setAssets] = useState<AttachedAsset[]>([
    {
      id: 'ast-1',
      name: 'Main_Paper_Final.pdf',
      meta: '14.2 MB • Updated 2 mins ago',
      access: 'Paid ($25.00)',
      icon: 'picture_as_pdf',
    },
    {
      id: 'ast-2',
      name: 'Simulation_Data_Set.csv',
      meta: '2.1 GB • Local Copy Only',
      access: 'Free',
      icon: 'dataset',
    },
  ]);

  const [paidDownloads, setPaidDownloads] = useState(true);
  const [bundlePrice, setBundlePrice] = useState('49.99');
  const [visibility, setVisibility] = useState<'public' | 'private' | 'org'>('public');

  const estimatedEarnings = ((parseFloat(bundlePrice) || 0) * 0.85).toFixed(2);

  const handleNativeFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setUploadedFileName(`${f.name} (${(f.size / (1024 * 1024)).toFixed(1)} MB)`);
      onNotify('Media Attached', `${f.name} queued in Secure Vault.`);
    }
  };

  const handleAddTag = () => {
    const trimmed = newTagText.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setNewTagText('');
    setAddingTag(false);
  };

  const handleFinalize = () => {
    const title = englishTitle.trim() || 'Untitled Research Monograph';
    const item: ContentItem = {
      id: `cnt-${Date.now()}`,
      title,
      banglaTitle: banglaTitle.trim(),
      formatMeta:
        uploadMode === 'youtube'
          ? 'External Stream • HD Video'
          : uploadedFileName
            ? `MP4 Video • ${uploadedFileName}`
            : 'MP4 Video • 1.4 GB • 38:20',
      category: 'Science',
      difficulty: 'Advanced',
      status: visibility === 'public' ? 'Published' : 'Draft',
      author: 'Dr. Ariful',
      authorInitials: 'DA',
      authorAvatar: ASSETS.scholarMale,
      modifiedDate: 'Just Now',
      thumbnail: ASSETS.quantumPreview,
      iconType: 'movie',
    };
    onPublishResearch(item);
    onNavigate('content', 'push_back');
  };

  const handleDiscard = () => {
    onNotify('Draft Discarded', 'Returned to Content Library without saving.', 'info');
    onNavigate('content', 'push_back');
  };

  return (
    <ScholarShell
      variant="creator-studio"
      activeScreen="creator-studio"
      onNavigate={onNavigate}
      onNotify={onNotify}
      onPrimaryAction={() => fileInputRef.current?.click()}
    >
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs">
              <span className="font-bold text-[#ffb786] uppercase tracking-wider">Secure Vault</span>
              <span className="text-[#8c909f]">·</span>
              <span className="text-[#c2c6d6] flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">verified_user</span>
                AES-256 Encryption Active
              </span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-extrabold font-headline tracking-tight text-[#dfe2eb]">
              Publish New Research
            </h1>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDiscard}
              className="px-5 py-2.5 rounded-lg bg-[#262a31] text-[#dfe2eb] font-semibold hover:bg-[#31353c] transition-colors border border-[#424754]/20 whitespace-nowrap"
            >
              Discard Draft
            </button>
            <button
              type="button"
              onClick={handleFinalize}
              className="px-5 py-2.5 rounded-lg bg-[#adc6ff] text-[#00285d] font-bold shadow-lg shadow-[#adc6ff]/15 hover:brightness-105 transition-all whitespace-nowrap"
            >
              Review &amp; Finalize
            </button>
          </div>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* Primary Column */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            {/* Hybrid Media Upload */}
            <section className="bg-[#1c2026] rounded-xl p-6 shadow-sm">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <h3 className="text-lg font-bold font-headline flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#adc6ff]">movie</span>
                  Core Media Asset
                </h3>
                <div className="flex bg-[#181c22] p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setUploadMode('native')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                      uploadMode === 'native'
                        ? 'bg-[#1c2026] text-[#adc6ff] shadow-sm'
                        : 'text-[#c2c6d6] hover:text-white'
                    }`}
                  >
                    Native Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadMode('youtube')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                      uploadMode === 'youtube'
                        ? 'bg-[#1c2026] text-[#adc6ff] shadow-sm'
                        : 'text-[#c2c6d6] hover:text-white'
                    }`}
                  >
                    YouTube Link
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,.pdf"
                className="hidden"
                onChange={handleNativeFilePick}
              />

              {uploadMode === 'native' ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#424754]/50 rounded-xl p-10 flex flex-col items-center justify-center bg-[#181c22] group cursor-pointer hover:border-[#adc6ff]/60 transition-colors text-center"
                >
                  <div className="w-16 h-16 rounded-full bg-[#adc6ff]/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[#adc6ff] text-3xl">cloud_upload</span>
                  </div>
                  <p className="text-[#dfe2eb] font-semibold mb-1">
                    {uploadedFileName ? `Selected: ${uploadedFileName}` : 'Drag and drop research presentation'}
                  </p>
                  <p className="text-[#c2c6d6] text-sm">MP4, MOV, or WEBM (Max 5GB)</p>
                </div>
              ) : (
                <div className="bg-[#181c22] rounded-xl p-6 space-y-3">
                  <label className="block text-xs font-bold text-[#c2c6d6] uppercase tracking-wider">
                    Unlisted / Academic YouTube URL
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="url"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://youtube.com/watch?v=..."
                      className="flex-1 bg-[#262a31] border-none rounded-lg px-4 py-3 text-sm text-[#dfe2eb] placeholder:text-[#8c909f] focus:ring-2 focus:ring-[#adc6ff]/50 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onNotify('Stream Verified', 'YouTube video metadata synced with Scholar OS.', 'success')
                      }
                      className="px-4 py-2 rounded-lg bg-[#4d8eff] text-[#00285d] text-xs font-bold whitespace-nowrap"
                    >
                      Verify Stream
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Bilingual Metadata Editor */}
            <section className="bg-[#1c2026] rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold font-headline flex items-center gap-2 mb-6">
                <span className="material-symbols-outlined text-[#adc6ff]">translate</span>
                Research Metadata
              </h3>
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider block">
                      Research Title (English)
                    </label>
                    <input
                      type="text"
                      value={englishTitle}
                      onChange={(e) => setEnglishTitle(e.target.value)}
                      placeholder="Enter formal English title"
                      className="w-full bg-[#262a31] border-none rounded-lg p-3 text-[#dfe2eb] placeholder:text-[#8c909f] focus:ring-2 focus:ring-[#adc6ff]/50 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider block">
                      গবেষণার শিরোনাম (Bangla)
                    </label>
                    <input
                      type="text"
                      value={banglaTitle}
                      onChange={(e) => setBanglaTitle(e.target.value)}
                      placeholder="বাংলায় গবেষণার নাম লিখুন"
                      className="w-full bg-[#262a31] border-none rounded-lg p-3 text-[#dfe2eb] placeholder:text-[#8c909f] focus:ring-2 focus:ring-[#adc6ff]/50 leading-relaxed outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider block">
                    Abstract / Description
                  </label>
                  <textarea
                    rows={4}
                    value={abstract}
                    onChange={(e) => setAbstract(e.target.value)}
                    placeholder="Briefly explain the impact and scope of this research..."
                    className="w-full bg-[#262a31] border-none rounded-lg p-3 text-[#dfe2eb] placeholder:text-[#8c909f] focus:ring-2 focus:ring-[#adc6ff]/50 outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-lg bg-[#404a59]/60 text-[#bdc7d9] text-xs font-medium flex items-center gap-1.5"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                        className="hover:text-white flex items-center"
                        aria-label={`Remove ${tag}`}
                      >
                        <span className="material-symbols-outlined text-sm">close</span>
                      </button>
                    </span>
                  ))}

                  {addingTag ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newTagText}
                        onChange={(e) => setNewTagText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                        placeholder="Topic name"
                        autoFocus
                        className="bg-[#262a31] rounded-lg px-2.5 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-[#adc6ff]"
                      />
                      <button
                        type="button"
                        onClick={handleAddTag}
                        className="px-2.5 py-1 rounded-lg bg-[#adc6ff] text-[#00285d] text-xs font-bold"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingTag(true)}
                      className="px-3 py-1 rounded-lg border border-[#424754] text-[#8c909f] text-xs font-medium hover:text-[#adc6ff] hover:border-[#adc6ff] transition-colors flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">add</span> Add Tag
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Downloadable Assets */}
            <section className="bg-[#1c2026] rounded-xl p-6 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold font-headline flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#adc6ff]">attachment</span>
                  Downloadable Research Assets
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const id = `ast-${Date.now()}`;
                    setAssets((prev) => [
                      ...prev,
                      {
                        id,
                        name: `Appendix_Notes_v${prev.length + 1}.pdf`,
                        meta: '3.8 MB • Just added',
                        access: paidDownloads ? `Paid ($${bundlePrice})` : 'Free',
                        icon: 'picture_as_pdf',
                      },
                    ]);
                    onNotify('Asset Added', 'New research attachment added to package.');
                  }}
                  className="text-[#adc6ff] text-sm font-bold hover:underline"
                >
                  Add New File
                </button>
              </div>
              <div className="space-y-3">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between p-4 bg-[#181c22] rounded-lg border border-[#424754]/20"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded flex items-center justify-center ${
                          asset.icon === 'picture_as_pdf' ? 'bg-red-500/10' : 'bg-blue-500/10'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined ${
                            asset.icon === 'picture_as_pdf' ? 'text-red-400' : 'text-blue-400'
                          }`}
                        >
                          {asset.icon}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-[#dfe2eb]">{asset.name}</p>
                        <p className="text-xs text-[#c2c6d6]">{asset.meta}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="text-right">
                        <p className="text-[10px] text-[#c2c6d6] uppercase font-bold">Access</p>
                        <p
                          className={`text-sm font-bold tabular-nums ${
                            asset.access === 'Free' ? 'text-[#adc6ff]' : 'text-[#ffb786]'
                          }`}
                        >
                          {asset.access}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAssets((prev) =>
                            prev.map((a) =>
                              a.id === asset.id
                                ? { ...a, access: a.access === 'Free' ? 'Paid ($25.00)' : 'Free' }
                                : a,
                            ),
                          )
                        }
                        title="Toggle Free / Paid access"
                        className="text-[#8c909f] hover:text-[#dfe2eb] p-1 rounded"
                      >
                        <span className="material-symbols-outlined">more_vert</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Side Column */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {/* Pricing Controls */}
            <section className="bg-[#1c2026] rounded-xl p-6 shadow-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 p-3 pointer-events-none">
                <span className="material-symbols-outlined text-[#ffb786]/15 text-6xl">payments</span>
              </div>
              <h3 className="text-lg font-bold font-headline mb-6 relative">Pricing &amp; Monetization</h3>
              <div className="space-y-4 relative">
                <div className="flex items-center justify-between p-3 bg-[#262a31] rounded-lg">
                  <span className="text-sm font-medium">Allow Paid Downloads</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={paidDownloads}
                    onClick={() => setPaidDownloads((prev) => !prev)}
                    className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors ${
                      paidDownloads ? 'bg-[#adc6ff] justify-end' : 'bg-[#424754] justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 bg-[#00285d] rounded-full" />
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider block">
                    Asset Bundle Price (USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8c909f] font-bold">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={!paidDownloads}
                      value={bundlePrice}
                      onChange={(e) => setBundlePrice(e.target.value)}
                      className="w-full bg-[#262a31] border-none rounded-lg p-3 pl-8 text-[#dfe2eb] font-bold font-mono tabular-nums focus:ring-2 focus:ring-[#adc6ff]/50 outline-none disabled:opacity-50"
                    />
                  </div>
                </div>
                <p className="text-xs text-[#c2c6d6] leading-relaxed tabular-nums">
                  Estimated earnings:{' '}
                  <span className="text-[#adc6ff] font-bold">
                    ${paidDownloads ? estimatedEarnings : '0.00'} per sale
                  </span>{' '}
                  after platform fees and processing.
                </p>
              </div>
            </section>

            {/* Visibility Settings */}
            <section className="bg-[#1c2026] rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold font-headline mb-6">Visibility &amp; Access</h3>
              <div className="space-y-3">
                {[
                  {
                    id: 'public' as const,
                    icon: 'public',
                    title: 'Public Peer Review',
                    desc: 'Visible to all authenticated scholars in the repository.',
                  },
                  {
                    id: 'private' as const,
                    icon: 'lock',
                    title: 'Private Archive',
                    desc: 'Only accessible via your personal Secure Vault.',
                  },
                  {
                    id: 'org' as const,
                    icon: 'group',
                    title: 'Organization Only',
                    desc: 'Limit access to members of your verified institution.',
                  },
                ].map((opt) => {
                  const selected = visibility === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVisibility(opt.id)}
                      className={`w-full text-left flex items-start gap-4 p-4 rounded-lg transition-colors border ${
                        selected
                          ? 'bg-[#4d8eff]/10 border-[#adc6ff]/30'
                          : 'border-transparent hover:bg-[#262a31]'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined mt-0.5 ${
                          selected ? 'text-[#adc6ff]' : 'text-[#8c909f]'
                        }`}
                      >
                        {opt.icon}
                      </span>
                      <div>
                        <p className={`font-bold text-sm ${selected ? 'text-[#adc6ff]' : 'text-white'}`}>
                          {opt.title}
                        </p>
                        <p className="text-xs text-[#c2c6d6] mt-0.5">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Quick Preview Card */}
            <section className="bg-[#262a31] rounded-xl overflow-hidden border border-[#424754]/20">
              <div className="aspect-video w-full bg-[#1c2026] relative">
                <img
                  src={ASSETS.quantumPreview}
                  alt="Repository Preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => onNotify('Live Preview', `Previewing "${englishTitle}" in player.`, 'info')}
                    className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:scale-110 transition-transform"
                    aria-label="Play preview"
                  >
                    <span className="material-symbols-outlined text-3xl">play_arrow</span>
                  </button>
                </div>
                <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/70 rounded text-[10px] font-bold text-white uppercase tracking-wider">
                  Live Preview
                </div>
              </div>
              <div className="p-4">
                <p className="text-xs font-bold text-[#adc6ff] mb-1 uppercase tracking-widest">
                  Repository Preview
                </p>
                <p className="text-sm font-semibold text-[#dfe2eb] mb-3 truncate">
                  {englishTitle || 'Untitled Research Monograph'}
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    <AvatarImage
                      src={ASSETS.scholarMale}
                      alt="Collaborator 1"
                      initials="C1"
                      className="w-6 h-6 rounded-full border border-[#1c2026] object-cover"
                    />
                    <AvatarImage
                      src={ASSETS.scholarFemale}
                      alt="Collaborator 2"
                      initials="C2"
                      className="w-6 h-6 rounded-full border border-[#1c2026] object-cover"
                    />
                  </div>
                  <p className="text-xs text-[#c2c6d6]">+2 collaborators</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </ScholarShell>
  );
}

import { useMemo, useState } from 'react';
import { BroadcastHistoryItem, ScreenId, TransitionType } from '../types';
import { AdminShell } from '../components/layout/AdminShell';

interface CommunicationsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  history: BroadcastHistoryItem[];
  onPublishBroadcast: (item: BroadcastHistoryItem) => void;
}

const SEGMENT_REACH: Record<string, { reach: string; audience: BroadcastHistoryItem['audience'] }> = {
  'All Active Users': { reach: '12,482 Users', audience: 'Global' },
  'Scholars Only': { reach: '1,840 Scholars', audience: 'Scholars' },
  'Premium Subscribers': { reach: '6,210 Subscribers', audience: 'Subscribers' },
  'Inactive (30+ days)': { reach: '3,190 Users', audience: 'Global' },
};

export function CommunicationsScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  history,
  onPublishBroadcast,
}: CommunicationsScreenProps) {
  const [title, setTitle] = useState('New Curriculum Updates for 2026');
  const [body, setBody] = useState(
    'The latest updates for the 2026 scholarship cycle are now live. Check out the revised modules.',
  );
  const [segment, setSegment] = useState('All Active Users');
  const [channel, setChannel] = useState<'in-app' | 'email'>('in-app');
  const [searchQuery, setSearchQuery] = useState('');

  const reachInfo = SEGMENT_REACH[segment] ?? SEGMENT_REACH['All Active Users'];

  const filteredHistory = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return history;
    return history.filter(
      (h) =>
        h.title.toLowerCase().includes(q) ||
        h.subtitle.toLowerCase().includes(q) ||
        h.audience.toLowerCase().includes(q),
    );
  }, [history, searchQuery]);

  const appendFormat = (token: string) => {
    setBody((prev) => `${prev}${prev.endsWith(' ') || prev === '' ? '' : ' '}${token}`);
  };

  const handlePublish = () => {
    const finalTitle = title.trim() || 'Platform Announcement';
    const finalBody = body.trim() || 'New announcement published to Okkhor ecosystem.';
    onPublishBroadcast({
      id: `bc-${Date.now()}`,
      title: finalTitle,
      subtitle: finalBody.slice(0, 64),
      date: 'Today',
      time: 'Just now',
      audience: reachInfo.audience,
      openRate: 100,
      deliveredText: reachInfo.reach.split(' ')[0],
      icon: channel === 'in-app' ? 'campaign' : 'mail',
      accent: 'primary',
    });
    onNavigate('analytics', 'push_back');
  };

  return (
    <AdminShell
      activeScreen="communications"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="auto_awesome"
      topBarSearchPlaceholder="Search communications..."
      topBarSearchValue={searchQuery}
      onTopBarSearchChange={setSearchQuery}
      topBarTabs={[
        { label: 'Communications', target: 'communications', active: true },
        { label: 'Analytics', target: 'analytics', active: false },
      ]}
    >
      <div className="p-6 lg:p-8 bg-[#0a0e14]">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-extrabold font-headline tracking-tight text-white">
                Broadcast Center
              </h2>
              <p className="text-[#c2c6d6] mt-1 text-sm">
                Design, target, and distribute announcements across the Okkhor ecosystem.
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onNotify('Draft Saved', `Saved "${title || 'Untitled'}" to communication drafts.`)
                }
                className="px-5 py-2.5 rounded-xl border border-[#424754]/40 text-white font-semibold text-sm hover:bg-[#262a31] transition-all active:scale-95 whitespace-nowrap"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() =>
                  onNotify('Delivery Scheduled', `Scheduled for ${reachInfo.reach} at 2:00 PM.`, 'info')
                }
                className="px-5 py-2.5 rounded-xl technical-gradient text-[#00285d] font-bold text-sm shadow-xl shadow-[#adc6ff]/20 active:scale-95 transition-all whitespace-nowrap"
              >
                Schedule Delivery
              </button>
            </div>
          </div>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-12 gap-6">
            {/* Composer Panel */}
            <div className="col-span-12 lg:col-span-7 space-y-6">
              <div className="bg-[#1c2026] rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                  <span className="material-symbols-outlined text-[#adc6ff]">edit_note</span>
                  <h3 className="font-bold text-lg font-headline text-white">Message Composer</h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#8c909f] uppercase tracking-wider mb-2">
                      Announcement Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. New Curriculum Updates for 2026"
                      className="w-full bg-[#262a31] border border-[#424754]/20 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-[#adc6ff]/50 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#8c909f] uppercase tracking-wider mb-2">
                      Message Body
                    </label>
                    <div className="bg-[#262a31] border border-[#424754]/20 rounded-lg overflow-hidden">
                      <div className="flex gap-1.5 p-2 bg-[#31353c] border-b border-[#424754]/20">
                        <button
                          type="button"
                          onClick={() => appendFormat('**bold**')}
                          className="p-1.5 hover:bg-[#1c2026] rounded transition-colors"
                          aria-label="Bold"
                        >
                          <span className="material-symbols-outlined text-sm">format_bold</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => appendFormat('_italic_')}
                          className="p-1.5 hover:bg-[#1c2026] rounded transition-colors"
                          aria-label="Italic"
                        >
                          <span className="material-symbols-outlined text-sm">format_italic</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => appendFormat('https://okkhor.org/updates')}
                          className="p-1.5 hover:bg-[#1c2026] rounded transition-colors"
                          aria-label="Insert link"
                        >
                          <span className="material-symbols-outlined text-sm">link</span>
                        </button>
                        <div className="w-px h-4 bg-[#424754]/40 self-center mx-1" />
                        <button
                          type="button"
                          onClick={() => onNotify('Media Attachment', 'Embedded banner preview ready.', 'info')}
                          className="p-1.5 hover:bg-[#1c2026] rounded transition-colors"
                          aria-label="Attach image"
                        >
                          <span className="material-symbols-outlined text-sm">image</span>
                        </button>
                      </div>
                      <textarea
                        rows={6}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Write your message here..."
                        className="w-full bg-transparent border-none focus:ring-0 text-[#dfe2eb] p-4 resize-none outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#8c909f] uppercase tracking-wider mb-2">
                        Target Segment
                      </label>
                      <select
                        value={segment}
                        onChange={(e) => setSegment(e.target.value)}
                        aria-label="Target segment"
                        className="w-full bg-[#262a31] border border-[#424754]/20 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-[#adc6ff]/50 outline-none"
                      >
                        <option>All Active Users</option>
                        <option>Scholars Only</option>
                        <option>Premium Subscribers</option>
                        <option>Inactive (30+ days)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#8c909f] uppercase tracking-wider mb-2">
                        Delivery Channel
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setChannel('in-app')}
                          className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 border transition-colors ${
                            channel === 'in-app'
                              ? 'bg-[#adc6ff]/15 border-[#adc6ff]/40 text-[#adc6ff]'
                              : 'bg-[#262a31] border-[#424754]/20 text-[#c2c6d6]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">app_registration</span>
                          <span className="text-xs font-bold">In-App</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setChannel('email')}
                          className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 border transition-colors ${
                            channel === 'email'
                              ? 'bg-[#adc6ff]/15 border-[#adc6ff]/40 text-[#adc6ff]'
                              : 'bg-[#262a31] border-[#424754]/20 text-[#c2c6d6]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">mail</span>
                          <span className="text-xs font-bold">Email</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Target Insights */}
              <div className="bg-[#181c22] border border-[#424754]/20 rounded-xl p-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#ffb786]/15 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#ffb786]">groups</span>
                  </div>
                  <div>
                    <p className="text-xs text-[#c2c6d6] font-medium">Estimated Reach</p>
                    <p className="text-xl font-bold text-white font-headline tabular-nums">
                      {reachInfo.reach}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs text-[#ffb786] font-bold">
                  Optimal Time: 2:00 PM
                </div>
              </div>
            </div>

            {/* Preview & Actions Panel */}
            <div className="col-span-12 lg:col-span-5 space-y-6">
              <div className="bg-[#1c2026] rounded-xl p-6 shadow-sm overflow-hidden relative">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#adc6ff]">visibility</span>
                    <h3 className="font-bold text-lg font-headline text-white">Live Preview</h3>
                  </div>
                  <span className="text-[11px] text-[#8c909f] font-bold uppercase tracking-widest">
                    {channel === 'in-app' ? 'Mobile View' : 'Inbox View'}
                  </span>
                </div>

                <div className="relative mx-auto w-full max-w-[270px] aspect-[9/15] bg-[#0a0e14] rounded-[2.25rem] border-8 border-[#31353c] p-4 shadow-2xl overflow-hidden">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-[#31353c] rounded-b-2xl" />
                  <div className="absolute inset-0 opacity-20 technical-gradient pointer-events-none" />

                  <div className="relative z-10 mt-12 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-4 shadow-xl">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="w-6 h-6 rounded-md bg-white flex items-center justify-center">
                        <span className="material-symbols-outlined material-symbols-filled text-[14px] text-[#005ac2]">
                          auto_awesome
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-white/80 uppercase">Okkhor</span>
                      <span className="text-[10px] text-white/60 ml-auto">now</span>
                    </div>
                    <h4 className="text-sm font-bold text-white mb-1 truncate">
                      {title || 'Announcement Preview'}
                    </h4>
                    <p className="text-[11px] text-white/75 leading-relaxed line-clamp-3">
                      {body || 'Your broadcast message body will appear here.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Publish Now CTA -> Analytics (push_back per prompt.txt) */}
              <div className="bg-[#adc6ff]/5 rounded-xl p-6 border border-[#adc6ff]/20">
                <button
                  type="button"
                  onClick={handlePublish}
                  className="w-full technical-gradient py-4 rounded-xl text-[#00285d] font-black text-lg font-headline shadow-lg shadow-[#adc6ff]/25 flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
                >
                  <span className="material-symbols-outlined">send</span>
                  <span>Publish Now</span>
                </button>
                <p className="text-center text-xs text-[#c2c6d6] mt-4">
                  This message will be delivered to {reachInfo.reach}.
                </p>
              </div>
            </div>

            {/* History Section */}
            <div className="col-span-12">
              <div className="bg-[#1c2026] rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#adc6ff]">history</span>
                    <h3 className="font-bold text-lg font-headline text-white">
                      Communication History
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('analytics', 'push')}
                    className="text-sm text-[#adc6ff] font-bold hover:underline"
                  >
                    View All Reports
                  </button>
                </div>

                <div className="space-y-3 overflow-x-auto">
                  <div className="min-w-[680px] grid grid-cols-12 px-4 py-2 text-[10px] font-bold text-[#8c909f] uppercase tracking-widest border-b border-[#424754]/20">
                    <div className="col-span-5">Announcement</div>
                    <div className="col-span-2">Date</div>
                    <div className="col-span-2">Audience</div>
                    <div className="col-span-3 text-right">Performance (Open / Delivery)</div>
                  </div>

                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      className="min-w-[680px] grid grid-cols-12 px-4 py-4 bg-[#181c22] hover:bg-[#262a31] rounded-xl transition-all items-center gap-4"
                    >
                      <div className="col-span-5 flex items-center gap-4">
                        <div
                          className={`w-10 h-10 rounded-lg bg-[#31353c] flex items-center justify-center shrink-0 ${
                            item.accent === 'primary'
                              ? 'text-[#adc6ff]'
                              : item.accent === 'tertiary'
                                ? 'text-[#ffb786]'
                                : 'text-[#8c909f]'
                          }`}
                        >
                          <span className="material-symbols-outlined">{item.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-bold text-white text-sm truncate">{item.title}</h5>
                          <p className="text-xs text-[#c2c6d6] truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="col-span-2 tabular-nums">
                        <p className="text-sm text-[#dfe2eb]">{item.date}</p>
                        <p className="text-[11px] text-[#8c909f] font-medium">{item.time}</p>
                      </div>
                      <div className="col-span-2">
                        <span
                          className={`text-xs font-semibold ${
                            item.audience === 'Scholars'
                              ? 'text-[#ffb786]'
                              : item.audience === 'Global'
                                ? 'text-[#adc6ff]'
                                : 'text-[#c2c6d6]'
                          }`}
                        >
                          {item.audience}
                        </span>
                      </div>
                      <div className="col-span-3">
                        <div className="flex flex-col gap-1.5 items-end tabular-nums">
                          <div className="flex justify-between w-full text-[11px] font-bold">
                            <span
                              className={
                                item.accent === 'tertiary'
                                  ? 'text-[#ffb786]'
                                  : item.accent === 'primary'
                                    ? 'text-[#adc6ff]'
                                    : 'text-[#c2c6d6]'
                              }
                            >
                              {item.openRate}% Opened
                            </span>
                            <span className="text-[#c2c6d6] font-mono">{item.deliveredText}</span>
                          </div>
                          <div className="w-full h-1.5 bg-[#31353c] rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                item.accent === 'tertiary'
                                  ? 'bg-[#ffb786]'
                                  : item.accent === 'primary'
                                    ? 'technical-gradient'
                                    : 'bg-[#424754]'
                              }`}
                              style={{ width: `${item.openRate}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

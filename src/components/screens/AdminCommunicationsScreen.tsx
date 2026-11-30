import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { AdminPanelShell } from '../AdminPanelShell';

const AUDIENCE_REACH: Record<'Global' | 'Scholars' | 'Subscribers', string> = {
  Global: '48,200 Recipients',
  Scholars: '1,420 Verified Scholars',
  Subscribers: '19,840 Premium Learners',
};

export const AdminCommunicationsScreen: React.FC = () => {
  const { showToast } = useApp();
  const { session, governance, refreshGovernance, publishBroadcast } = useAdminAuth();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'Global' | 'Scholars' | 'Subscribers'>('Global');
  const [channel, setChannel] = useState<'in-app' | 'email'>('in-app');
  const [historySearch, setHistorySearch] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  const broadcasts = governance?.broadcasts ?? [];

  const filteredBroadcasts = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return broadcasts;
    return broadcasts.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.audience.toLowerCase().includes(q)
    );
  }, [broadcasts, historySearch]);

  const applyFormat = (snippet: string) => {
    setBody((prev) => (prev ? `${prev} ${snippet}` : snippet));
  };

  const handlePublishNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      showToast('Enter both an announcement title and message body.', 'warning');
      return;
    }
    setSending(true);
    const res = await publishBroadcast({
      title: title.trim(),
      body: body.trim(),
      audience,
      channel,
      deliveredText: AUDIENCE_REACH[audience],
    });
    setSending(false);
    if (!res.ok) {
      showToast(res.error || 'Could not dispatch platform announcement.', 'warning');
      return;
    }
    setTitle('');
    setBody('');
    showToast(`Dispatched "${title.trim()}" to ${AUDIENCE_REACH[audience]}.`, 'success');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-communications"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Broadcast Center"
      sidebarIcon="campaign"
      topSearchPlaceholder="Filter broadcast history..."
      topSearchValue={historySearch}
      onTopSearchChange={setHistorySearch}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Revenue &amp; Comms / Broadcast Center
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Platform Announcements &amp; Broadcasts
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Compose targeted in-app alerts and email dispatches for scholars, subscribers, or the entire Okkhor network.
          </p>
        </div>
        <div className="text-xs text-on-surface-variant tabular-nums">
          Estimated Segment Reach:{' '}
          <span className="font-bold text-primary">{AUDIENCE_REACH[audience]}</span>
        </div>
      </div>

      {/* Composer + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-6">
        <form
          onSubmit={handlePublishNow}
          className="xl:col-span-7 bg-surface-container rounded-2xl border border-outline-variant/20 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Announcement Composer
            </h2>
            <div className="inline-flex rounded-xl bg-surface-container-high border border-outline-variant/25 p-1">
              {(['in-app', 'email'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    channel === ch
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {ch === 'in-app' ? 'In-App' : 'Email'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label
                htmlFor="broadcast-title"
                className="block text-xs font-bold text-on-surface-variant mb-1.5"
              >
                Announcement Title
              </label>
              <input
                id="broadcast-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Autumn Monograph Submission Window Open"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="broadcast-audience"
                className="block text-xs font-bold text-on-surface-variant mb-1.5"
              >
                Target Segment
              </label>
              <select
                id="broadcast-audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value as typeof audience)}
                className="w-full px-3 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="Global">Global Network</option>
                <option value="Scholars">Verified Scholars</option>
                <option value="Subscribers">Paid Subscribers</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="broadcast-body" className="text-xs font-bold text-on-surface-variant">
                Message Body
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyFormat('**Highlighted Notice**')}
                  className="px-2 py-1 rounded-md bg-surface-container-high text-[11px] font-bold text-on-surface-variant hover:text-on-surface"
                >
                  Bold
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('_Key Policy Update_')}
                  className="px-2 py-1 rounded-md bg-surface-container-high text-[11px] font-italic text-on-surface-variant hover:text-on-surface"
                >
                  Italic
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('[Read Guidelines](https://okkhor.edu/guidelines)')}
                  className="px-2 py-1 rounded-md bg-surface-container-high text-[11px] font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  Link
                </button>
              </div>
            </div>
            <textarea
              id="broadcast-body"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the platform update, maintenance window, or editorial announcement..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/20">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => showToast('Saved announcement draft to your admin workspace.', 'info')}
                className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary whitespace-nowrap shrink-0"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() =>
                  showToast(`Scheduled delivery window queued for ${AUDIENCE_REACH[audience]}.`, 'info')
                }
                className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary whitespace-nowrap shrink-0"
              >
                Schedule Delivery
              </button>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 disabled:opacity-50 transition-opacity flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-base">send</span>
              <span>{sending ? 'Dispatching...' : 'Publish Now'}</span>
            </button>
          </div>
        </form>

        {/* Live Delivery Preview Frame */}
        <div className="xl:col-span-5 bg-surface-container rounded-2xl border border-outline-variant/20 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline text-sm font-bold text-on-surface uppercase tracking-wider">
                Live {channel === 'in-app' ? 'Mobile Alert' : 'Inbox Email'} Preview
              </h2>
              <span className="text-xs font-semibold text-primary">{audience}</span>
            </div>

            <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/25 p-5">
              <div className="flex items-center gap-2.5 pb-3 mb-3 border-b border-outline-variant/15">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">
                    {channel === 'in-app' ? 'notifications_active' : 'mail'}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-on-surface">Okkhor Governance Desk</p>
                  <p className="text-[11px] text-on-surface-variant truncate">
                    {channel === 'in-app' ? 'In-App Banner · Just now' : 'notices@okkhor.edu · Verified'}
                  </p>
                </div>
              </div>

              <h3 className="font-headline text-base font-bold text-on-surface">
                {title.trim() || 'Your announcement headline appears here'}
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed mt-2 whitespace-pre-wrap">
                {body.trim() ||
                  'Start typing in the composer to preview exactly how scholars and learners will receive this dispatch.'}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant">
            <span>Target Segment</span>
            <span className="font-bold text-on-surface tabular-nums">{AUDIENCE_REACH[audience]}</span>
          </div>
        </div>
      </div>

      {/* Communication History */}
      <div className="bg-surface-container rounded-2xl border border-outline-variant/20 overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center justify-between">
          <div>
            <h2 className="font-headline text-base font-bold text-on-surface">
              Dispatch History &amp; Open Telemetry
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
              {filteredBroadcasts.length} logged platform broadcasts
            </p>
          </div>
        </div>

        <div className="divide-y divide-outline-variant/15">
          {filteredBroadcasts.length === 0 ? (
            <div className="py-10 px-5 text-center text-sm text-on-surface-variant">
              No broadcast announcements match your filter.
            </div>
          ) : (
            filteredBroadcasts.map((item) => (
              <div
                key={item.id}
                className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-high/30 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-surface-container-high text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-lg">{item.icon || 'campaign'}</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-on-surface truncate">{item.title}</h3>
                    <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-1">
                      {item.subtitle}
                    </p>
                    <p className="text-[11px] text-on-surface-variant mt-1">
                      {item.date} · {item.time} · <span className="font-semibold text-on-surface">{item.audience}</span> ·{' '}
                      {item.channel === 'in-app' ? 'In-App' : 'Email'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 shrink-0">
                  <div className="w-32">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-on-surface-variant">Open Rate</span>
                      <span className="font-bold text-on-surface tabular-nums">{item.openRate}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-container-lowest overflow-hidden">
                      <div
                        className="h-full rounded-full bg-tertiary"
                        style={{ width: `${Math.min(100, item.openRate)}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right min-w-[115px]">
                    <p className="text-xs font-bold text-on-surface tabular-nums">
                      {item.deliveredText}
                    </p>
                    <p className="text-[11px] text-on-surface-variant">Delivered</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminPanelShell>
  );
};

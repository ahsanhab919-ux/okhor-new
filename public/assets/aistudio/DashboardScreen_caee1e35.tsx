import { useMemo, useState } from 'react';
import { ASSETS } from '../data/initialData';
import { PendingApproval, ScreenId, TransitionType } from '../types';
import { downloadCsv } from '../utils/exportHelpers';
import { AdminShell } from '../components/layout/AdminShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface DashboardScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  approvals: PendingApproval[];
  onResolveApproval: (id: string, decision: 'approved' | 'rejected') => void;
  totalContentCount: number;
  publishedContentCount: number;
  inReviewContentCount: number;
}

const CHART_DATASETS: Record<
  '30d' | '90d' | 'ytd',
  { label: string; bars: { period: string; growth: number; consumption: number }[] }
> = {
  '30d': {
    label: 'Last 30 Days',
    bars: [
      { period: 'W1', growth: 40, consumption: 30 },
      { period: 'W2', growth: 55, consumption: 45 },
      { period: 'W3', growth: 75, consumption: 60 },
      { period: 'W4', growth: 90, consumption: 80 },
      { period: 'W5', growth: 65, consumption: 50 },
      { period: 'W6', growth: 85, consumption: 75 },
    ],
  },
  '90d': {
    label: 'Last 90 Days',
    bars: [
      { period: 'M1', growth: 48, consumption: 38 },
      { period: 'M2', growth: 62, consumption: 54 },
      { period: 'M3', growth: 78, consumption: 68 },
      { period: 'M4', growth: 94, consumption: 84 },
      { period: 'M5', growth: 72, consumption: 61 },
      { period: 'M6', growth: 88, consumption: 79 },
    ],
  },
  ytd: {
    label: 'Year to Date',
    bars: [
      { period: 'Q1', growth: 36, consumption: 28 },
      { period: 'Q2', growth: 52, consumption: 44 },
      { period: 'Q3', growth: 70, consumption: 59 },
      { period: 'Q4', growth: 95, consumption: 86 },
      { period: 'Q5', growth: 81, consumption: 73 },
      { period: 'Q6', growth: 92, consumption: 82 },
    ],
  },
};

export function DashboardScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  approvals,
  onResolveApproval,
  totalContentCount,
  publishedContentCount,
  inReviewContentCount,
}: DashboardScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [timeframe, setTimeframe] = useState<'30d' | '90d' | 'ytd'>('30d');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [showFullLog, setShowFullLog] = useState(false);

  const pendingList = useMemo(
    () => approvals.filter((a) => a.status === 'pending'),
    [approvals],
  );

  const activities = useMemo(() => {
    const base = [
      {
        id: 'act-1',
        icon: 'person_add',
        iconColor: 'text-[#adc6ff]',
        badge: true,
        actor: 'Dr. Shafi Ahmed',
        action: 'registered as a Content Expert.',
        meta: '2 minutes ago • Education Dept.',
      },
      {
        id: 'act-2',
        icon: 'video_library',
        iconColor: 'text-[#ffb786]',
        badge: false,
        actor: 'Video Course',
        action: '"Advanced Grammar v2" uploaded.',
        meta: '14 minutes ago • Content Team',
      },
      {
        id: 'act-3',
        icon: 'verified_user',
        iconColor: 'text-emerald-400',
        badge: false,
        actor: 'Curriculum Update',
        action: 'for Class X Science approved.',
        meta: '1 hour ago • Admin Approval',
      },
      {
        id: 'act-4',
        icon: 'payments',
        iconColor: 'text-[#adc6ff]',
        badge: false,
        actor: 'Settlement Batch #419',
        action: 'disbursed $14,200 to verified scholars.',
        meta: '3 hours ago • Finance Ops',
      },
    ];
    if (!searchQuery.trim()) return base;
    const q = searchQuery.toLowerCase();
    return base.filter(
      (item) =>
        item.actor.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const cycleTimeframe = () => {
    setTimeframe((prev) => (prev === '30d' ? '90d' : prev === '90d' ? 'ytd' : '30d'));
  };

  const handleExportReport = () => {
    downloadCsv(
      'okkhor-system-overview.csv',
      ['Period', 'User Growth Index', 'Content Consumption Index'],
      CHART_DATASETS[timeframe].bars.map((b) => [b.period, b.growth, b.consumption]),
    );
    onNotify('Overview Report Exported', `Downloaded ${CHART_DATASETS[timeframe].label} performance snapshot.`);
  };

  const activeBars = CHART_DATASETS[timeframe].bars;

  return (
    <AdminShell
      activeScreen="dashboard"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="auto_stories"
      topBarSearchPlaceholder="Search platform analytics..."
      topBarSearchValue={searchQuery}
      onTopBarSearchChange={setSearchQuery}
      topBarTabs={[
        { label: 'Dashboard', target: 'dashboard', active: true },
        { label: 'Analytics', target: 'analytics', active: false },
      ]}
    >
      <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div className="space-y-1">
            <h2 className="text-3xl font-headline font-extrabold tracking-tight text-white">
              {language === 'bn' ? 'সিস্টেম ওভারভিউ' : 'System Overview'}
            </h2>
            <p className="text-[#c2c6d6] text-sm">
              Real-time platform performance and management metrics.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              onClick={cycleTimeframe}
              className="px-4 py-2 bg-[#262a31] hover:bg-[#31353c] transition-colors rounded-lg text-sm font-semibold flex items-center gap-2 border border-[#424754]/20 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              <span>{CHART_DATASETS[timeframe].label}</span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="px-4 py-2 technical-gradient text-[#00285d] rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-[#4d8eff]/20 hover:brightness-105 active:scale-95 transition-all whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* KPI Cards Bento Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          <div className="bg-[#1c2026] p-6 rounded-xl relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-[#adc6ff]/10 rounded-lg text-[#adc6ff]">
                <span className="material-symbols-outlined">group</span>
              </div>
              <span className="text-emerald-400 text-xs font-bold flex items-center gap-1 tabular-nums">
                +12.5% <span className="material-symbols-outlined text-xs">trending_up</span>
              </span>
            </div>
            <p className="text-[#c2c6d6] text-xs font-medium uppercase tracking-wider mb-1">Total Users</p>
            <p className="text-2xl font-headline font-bold text-white tabular-nums">1.2M+</p>
          </div>

          <div className="bg-[#1c2026] p-6 rounded-xl relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-[#ffb786]/10 rounded-lg text-[#ffb786]">
                <span className="material-symbols-outlined">auto_graph</span>
              </div>
              <span className="text-emerald-400 text-xs font-bold flex items-center gap-1 tabular-nums">
                +8.2% <span className="material-symbols-outlined text-xs">trending_up</span>
              </span>
            </div>
            <p className="text-[#c2c6d6] text-xs font-medium uppercase tracking-wider mb-1">Active Learners</p>
            <p className="text-2xl font-headline font-bold text-white tabular-nums">458,290</p>
          </div>

          <div className="bg-[#1c2026] p-6 rounded-xl relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-[#adc6ff]/10 rounded-lg text-[#adc6ff]">
                <span className="material-symbols-outlined">library_books</span>
              </div>
              <span className="text-emerald-400 text-xs font-bold flex items-center gap-1 tabular-nums">
                +1.4k <span className="material-symbols-outlined text-xs">add</span>
              </span>
            </div>
            <p className="text-[#c2c6d6] text-xs font-medium uppercase tracking-wider mb-1">Total Content</p>
            <p className="text-2xl font-headline font-bold text-white tabular-nums">
              {(24806 + totalContentCount).toLocaleString()}
            </p>
          </div>

          <div className="bg-[#1c2026] p-6 rounded-xl relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                <span className="material-symbols-outlined">payments</span>
              </div>
              <span className="text-emerald-400 text-xs font-bold flex items-center gap-1 tabular-nums">
                +18% <span className="material-symbols-outlined text-xs">trending_up</span>
              </span>
            </div>
            <p className="text-[#c2c6d6] text-xs font-medium uppercase tracking-wider mb-1">Revenue</p>
            <p className="text-2xl font-headline font-bold text-white tabular-nums">$142.5K</p>
          </div>

          <div className="bg-[#1c2026] p-6 rounded-xl relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-[#4d8eff]/15 rounded-lg text-[#adc6ff]">
                <span className="material-symbols-outlined">bolt</span>
              </div>
              <span className="text-[#c2c6d6] text-xs font-bold flex items-center gap-1">
                Stable <span className="material-symbols-outlined text-xs">remove</span>
              </span>
            </div>
            <p className="text-[#c2c6d6] text-xs font-medium uppercase tracking-wider mb-1">Engagement</p>
            <p className="text-2xl font-headline font-bold text-white tabular-nums">74.2%</p>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-12 gap-8">
          {/* Trend Chart & Activity */}
          <div className="col-span-12 lg:col-span-8 space-y-8">
            <div className="bg-[#1c2026] rounded-xl p-6">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
                <h3 className="text-lg font-headline font-bold text-white">Growth vs. Consumption Trend</h3>
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#adc6ff]" />
                    <span className="text-[#c2c6d6]">User Growth</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#ffb786]" />
                    <span className="text-[#c2c6d6]">Content Consumption</span>
                  </div>
                </div>
              </div>

              <div className="h-64 relative flex items-end justify-between gap-3">
                {activeBars.map((bar, idx) => {
                  const isPeak = idx === 3;
                  const isHovered = hoveredBar === idx;
                  return (
                    <div
                      key={bar.period}
                      onMouseEnter={() => setHoveredBar(idx)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="flex flex-col flex-1 gap-2 h-full justify-end relative cursor-pointer"
                    >
                      {isHovered && (
                        <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-[#0a0e14] border border-[#424754]/50 px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums text-white whitespace-nowrap z-10 shadow-xl">
                          {bar.period}: {bar.growth}% / {bar.consumption}%
                        </div>
                      )}
                      <div className="flex items-end gap-1.5 h-full">
                        <div
                          className={`flex-1 rounded-t transition-all duration-200 ${
                            isPeak || isHovered ? 'bg-[#adc6ff]' : 'bg-[#adc6ff]/25 hover:bg-[#adc6ff]/45'
                          }`}
                          style={{ height: `${bar.growth}%` }}
                        />
                        <div
                          className={`flex-1 rounded-t transition-all duration-200 ${
                            isPeak || isHovered ? 'bg-[#ffb786]' : 'bg-[#ffb786]/25 hover:bg-[#ffb786]/45'
                          }`}
                          style={{ height: `${bar.consumption}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-center text-[#8c909f] font-mono">{bar.period}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Activity Feed */}
            <div className="bg-[#1c2026] rounded-xl p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-headline font-bold text-white">Recent Activity</h3>
                <button
                  type="button"
                  onClick={() => setShowFullLog((prev) => !prev)}
                  className="text-[#adc6ff] text-xs font-semibold hover:underline"
                >
                  {showFullLog ? 'Collapse Log' : 'View All Log'}
                </button>
              </div>
              <div className="space-y-5">
                {(showFullLog ? activities : activities.slice(0, 3)).map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-full bg-[#31353c] flex items-center justify-center">
                        <span className={`material-symbols-outlined text-[18px] ${item.iconColor}`}>
                          {item.icon}
                        </span>
                      </div>
                      {item.badge && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#adc6ff] rounded-full border-2 border-[#1c2026] flex items-center justify-center">
                          <span className="material-symbols-outlined text-[10px] text-[#00285d]">done</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-grow pb-4 border-b border-[#424754]/20">
                      <p className="text-sm text-white font-medium">
                        {item.actor}{' '}
                        <span className="text-[#c2c6d6] font-normal">{item.action}</span>
                      </p>
                      <p className="text-[11px] text-[#8c909f] mt-1">{item.meta}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side Panels */}
          <div className="col-span-12 lg:col-span-4 space-y-8">
            {/* Content Status Donut */}
            <div className="bg-[#1c2026] rounded-xl p-6">
              <h3 className="text-lg font-headline font-bold text-white mb-6">Content Status</h3>
              <div className="flex items-center justify-center mb-6">
                <div
                  className="w-40 h-40 rounded-full relative flex items-center justify-center"
                  style={{
                    background: 'conic-gradient(#4d8eff 0% 84%, #ffb786 84% 100%)',
                  }}
                >
                  <div className="w-28 h-28 rounded-full bg-[#1c2026] flex flex-col items-center justify-center">
                    <p className="text-2xl font-bold text-white tabular-nums">84%</p>
                    <p className="text-[10px] text-[#c2c6d6] uppercase tracking-wider">Ready</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#262a31] rounded-lg border border-[#424754]/15">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 rounded-full bg-[#adc6ff]" />
                    <span className="text-[10px] text-[#c2c6d6] font-bold uppercase tracking-wider">
                      Published
                    </span>
                  </div>
                  <p className="text-lg font-headline font-bold text-white tabular-nums">
                    {(12.4 + publishedContentCount * 0.01).toFixed(1)}k
                  </p>
                </div>
                <div className="p-3 bg-[#262a31] rounded-lg border border-[#424754]/15">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 rounded-full bg-[#ffb786]" />
                    <span className="text-[10px] text-[#c2c6d6] font-bold uppercase tracking-wider">
                      Review
                    </span>
                  </div>
                  <p className="text-lg font-headline font-bold text-white tabular-nums">
                    {(2.8 + inReviewContentCount * 0.01).toFixed(1)}k
                  </p>
                </div>
              </div>
            </div>

            {/* Scholar Verification Queue */}
            <div className="bg-[#1c2026] rounded-xl p-6">
              <h3 className="text-lg font-headline font-bold text-white mb-5">Scholar Verification</h3>
              <div className="space-y-3">
                {[
                  { name: 'Prof. Rahman Khalil', role: 'Linguistics Specialist', avatar: ASSETS.scholarMale, initials: 'RK' },
                  { name: 'Sarah T. Jesmin', role: 'Pedagogy Expert', avatar: ASSETS.scholarFemale, initials: 'SJ' },
                  { name: 'Zayed Abdullah', role: 'Physics Doctorate', avatar: ASSETS.scholarSenior, initials: 'ZA' },
                ].map((scholar) => (
                  <button
                    key={scholar.name}
                    type="button"
                    onClick={() => onNavigate('scholars', 'push')}
                    className="w-full flex items-center gap-4 p-3 hover:bg-[#31353c] transition-colors rounded-lg group text-left"
                  >
                    <AvatarImage
                      src={scholar.avatar}
                      alt={scholar.name}
                      initials={scholar.initials}
                      className="w-10 h-10 rounded-full object-cover grayscale group-hover:grayscale-0 transition-all"
                    />
                    <div className="flex-grow min-w-0">
                      <p className="text-sm font-bold text-white truncate">{scholar.name}</p>
                      <p className="text-xs text-[#c2c6d6] truncate">{scholar.role}</p>
                    </div>
                    <span className="material-symbols-outlined text-[#c2c6d6] text-lg">chevron_right</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onNavigate('scholars', 'push')}
                  className="w-full py-2.5 border border-[#424754]/40 rounded-lg text-xs font-bold text-[#c2c6d6] hover:text-white hover:bg-[#31353c] transition-all"
                >
                  View All Queue
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Action Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Pending Approvals */}
          <div className="bg-[#1c2026] rounded-xl overflow-hidden border border-[#424754]/20">
            <div className="bg-[#262a31] px-6 py-4 flex justify-between items-center">
              <h3 className="text-sm font-headline font-extrabold uppercase tracking-widest text-white">
                Pending Approvals
              </h3>
              <span className="bg-[#df7412] px-2.5 py-0.5 rounded text-[10px] font-extrabold text-[#461f00] tabular-nums">
                {pendingList.length} {pendingList.length === 1 ? 'ITEM' : 'CRITICAL'}
              </span>
            </div>

            {pendingList.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#c2c6d6]">
                All pending approvals have been reviewed.
              </div>
            ) : (
              <div className="divide-y divide-[#424754]/20">
                {pendingList.map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#31353c]/30 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          item.priority === 'critical'
                            ? 'bg-[#ffb786]'
                            : item.priority === 'normal'
                              ? 'bg-[#adc6ff]'
                              : 'bg-[#bdc7d9]'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                        <p className="text-xs text-[#c2c6d6] truncate">{item.requester}</p>
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onResolveApproval(item.id, 'approved')}
                        title="Approve"
                        aria-label={`Approve ${item.title}`}
                        className="p-2 hover:bg-emerald-500/15 text-emerald-400 rounded-lg transition-all active:scale-90"
                      >
                        <span className="material-symbols-outlined">check_circle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveApproval(item.id, 'rejected')}
                        title="Decline"
                        aria-label={`Decline ${item.title}`}
                        className="p-2 hover:bg-[#ffb4ab]/15 text-[#ffb4ab] rounded-lg transition-all active:scale-90"
                      >
                        <span className="material-symbols-outlined">cancel</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions Bento */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('scholars', 'push')}
              className="bg-[#1c2026] hover:bg-[#adc6ff]/10 transition-all rounded-xl p-6 flex flex-col items-center justify-center gap-3 border border-[#424754]/20 group"
            >
              <span className="material-symbols-outlined text-[#adc6ff] text-3xl group-hover:scale-110 transition-transform">
                person_add_alt
              </span>
              <span className="text-sm font-bold text-white">Invite Scholar</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('communications', 'slide_up')}
              className="bg-[#1c2026] hover:bg-[#ffb786]/10 transition-all rounded-xl p-6 flex flex-col items-center justify-center gap-3 border border-[#424754]/20 group"
            >
              <span className="material-symbols-outlined text-[#ffb786] text-3xl group-hover:scale-110 transition-transform">
                featured_video
              </span>
              <span className="text-sm font-bold text-white">Publish Ad</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('users', 'push')}
              className="bg-[#1c2026] hover:bg-[#adc6ff]/10 transition-all rounded-xl p-6 flex flex-col items-center justify-center gap-3 border border-[#424754]/20 group"
            >
              <span className="material-symbols-outlined text-[#adc6ff] text-3xl group-hover:scale-110 transition-transform">
                shield_person
              </span>
              <span className="text-sm font-bold text-white">Global Bans</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('analytics', 'push')}
              className="bg-[#262a31] hover:bg-[#31353c] rounded-xl p-6 flex flex-col items-center justify-center gap-3 border border-[#424754]/30 group relative overflow-hidden transition-all"
            >
              <span className="material-symbols-outlined text-white text-3xl group-hover:scale-110 transition-transform">
                analytics
              </span>
              <span className="text-sm font-bold text-white">Deep Analytics</span>
            </button>
          </div>
        </div>

        {/* Clean Footer */}
        <footer className="pt-8 pb-4 text-center border-t border-[#424754]/20">
          <p className="text-xs text-[#8c909f] font-medium">
            Okkhor Enterprise Administration · All platform operations audited
          </p>
        </footer>
      </div>
    </AdminShell>
  );
}

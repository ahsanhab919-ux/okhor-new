import { useMemo, useState } from 'react';
import { ScreenId, TransitionType } from '../types';
import { downloadCsv } from '../utils/exportHelpers';
import { AdminShell } from '../components/layout/AdminShell';

interface AnalyticsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
}

const RETENTION_DATA: Record<'30d' | '90d', { rate: string; bars: number[]; funnel: number[] }> = {
  '30d': {
    rate: '64.2%',
    bars: [100, 88, 76, 70, 66, 64, 62, 61, 60, 59],
    funnel: [124.5, 48.2, 12.1, 2.4],
  },
  '90d': {
    rate: '68.9%',
    bars: [100, 91, 82, 77, 73, 70, 69, 67, 65, 64],
    funnel: [362.0, 149.4, 38.6, 7.9],
  },
};

const COHORT_ROWS = [
  { range: 'Oct 23 - Oct 29', size: '4,210', weeks: [88, 72, 64, 52] },
  { range: 'Oct 16 - Oct 22', size: '3,850', weeks: [84, 68, 58, 45] },
  { range: 'Oct 09 - Oct 15', size: '5,120', weeks: [92, 78, 71, 62] },
];

export function AnalyticsScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
}: AnalyticsScreenProps) {
  const [range, setRange] = useState<'30d' | '90d'>('30d');
  const [contentFilter, setContentFilter] = useState('All Content');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredRetentionIdx, setHoveredRetentionIdx] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const base = RETENTION_DATA[range];
    const modifier =
      contentFilter === 'Video Tutorials'
        ? 1.04
        : contentFilter === 'Live Streams'
          ? 0.94
          : contentFilter === 'Interactive Lab'
            ? 1.08
            : 1;
    return {
      rate: base.rate,
      bars: base.bars.map((v) => Math.min(100, Math.round(v * modifier))),
      funnel: base.funnel.map((v) => +(v * modifier).toFixed(1)),
      watchTime: contentFilter === 'Interactive Lab' ? '48m 40s' : range === '90d' ? '45m 08s' : '42m 12s',
      completionRate: contentFilter === 'Interactive Lab' ? '82.1%' : range === '90d' ? '80.6%' : '78.4%',
    };
  }, [range, contentFilter]);

  const filteredCohorts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return COHORT_ROWS;
    return COHORT_ROWS.filter((c) => c.range.toLowerCase().includes(q) || c.size.includes(q));
  }, [searchQuery]);

  const handleExport = () => {
    downloadCsv(
      `okkhor-analytics-${range}.csv`,
      ['Cohort Range', 'Cohort Size', 'Week 1 %', 'Week 2 %', 'Week 4 %', 'Week 8 %'],
      filteredCohorts.map((c) => [c.range, c.size, ...c.weeks]),
    );
    onNotify('Analytics Exported', `Saved ${contentFilter} cohort metrics (${range.toUpperCase()}).`);
  };

  return (
    <AdminShell
      activeScreen="analytics"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="monitoring"
      showNewPipelineButton={false}
      topBarSearchPlaceholder="Search analytics..."
      topBarSearchValue={searchQuery}
      onTopBarSearchChange={setSearchQuery}
      topBarTabs={[
        { label: 'Dashboard', target: 'dashboard', active: false },
        { label: 'Analytics', target: 'analytics', active: true },
      ]}
    >
      <div className="p-6 lg:p-8 space-y-8 max-w-[1440px] mx-auto pb-24">
        {/* Filter Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#181c22] p-5 rounded-xl">
          <div>
            <h2 className="text-2xl font-bold font-headline text-white tracking-tight">
              Intelligence Canvas
            </h2>
            <p className="text-sm text-[#c2c6d6]">
              Real-time engagement and conversion mapping.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex bg-[#31353c] p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setRange('30d')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  range === '30d'
                    ? 'bg-[#1c2026] text-[#adc6ff] shadow-lg'
                    : 'text-[#c2c6d6] hover:text-white'
                }`}
              >
                Last 30 Days
              </button>
              <button
                type="button"
                onClick={() => setRange('90d')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  range === '90d'
                    ? 'bg-[#1c2026] text-[#adc6ff] shadow-lg'
                    : 'text-[#c2c6d6] hover:text-white'
                }`}
              >
                Last 90 Days
              </button>
            </div>
            <select
              value={contentFilter}
              onChange={(e) => setContentFilter(e.target.value)}
              aria-label="Filter analytics by content type"
              className="bg-[#31353c] border-none text-xs font-semibold text-[#dfe2eb] rounded-lg px-4 py-2 focus:ring-1 focus:ring-[#adc6ff] outline-none"
            >
              <option>All Content</option>
              <option>Video Tutorials</option>
              <option>Live Streams</option>
              <option>Interactive Lab</option>
            </select>
            <button
              type="button"
              onClick={handleExport}
              className="technical-gradient text-[#00285d] px-4 py-2 rounded-lg text-sm font-bold shadow-lg flex items-center gap-2 hover:brightness-105 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Top Row: Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Retention Curve */}
          <div className="bg-[#1c2026] p-6 rounded-xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-8">
              <div>
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mb-1">
                  User Retention
                </p>
                <h3 className="text-xl font-headline font-bold text-white">Churn Analysis</h3>
              </div>
              <div className="text-right">
                <span className="text-2xl font-headline font-black text-[#adc6ff] tabular-nums">
                  {metrics.rate}
                </span>
                <p className="text-[11px] text-[#adc6ff]/70">W4 Retention</p>
              </div>
            </div>

            <div className="h-48 flex items-end gap-1.5">
              {metrics.bars.map((val, idx) => (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredRetentionIdx(idx)}
                  onMouseLeave={() => setHoveredRetentionIdx(null)}
                  className="flex-1 h-full flex items-end relative cursor-pointer"
                >
                  {hoveredRetentionIdx === idx && (
                    <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-[#0a0e14] text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow">
                      {val}%
                    </span>
                  )}
                  <div
                    className={`w-full rounded-t-sm transition-all ${
                      idx === 5 || hoveredRetentionIdx === idx
                        ? 'bg-[#adc6ff]/60'
                        : 'bg-[#adc6ff]/25 hover:bg-[#adc6ff]/45'
                    }`}
                    style={{ height: `${val}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-4 text-[11px] text-[#c2c6d6] font-medium font-mono">
              <span>Day 0</span>
              <span>Day 7</span>
              <span>Day 14</span>
              <span>Day 30</span>
            </div>
          </div>

          {/* Conversion Funnel */}
          <div className="bg-[#1c2026] p-6 rounded-xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mb-1">
                  Acquisition
                </p>
                <h3 className="text-xl font-headline font-bold text-white">Conversion Funnel</h3>
              </div>
              <span className="px-2.5 py-1 bg-[#ffb786]/10 text-[#ffb786] text-xs font-bold rounded tabular-nums">
                +12% vs LY
              </span>
            </div>

            <div className="space-y-4">
              {[
                { label: 'Landing Page', val: `${metrics.funnel[0]}k`, width: '100%', accent: 'from-[#adc6ff] to-[#4d8eff]' },
                { label: 'Course Preview', val: `${metrics.funnel[1]}k`, width: '40%', accent: 'from-[#adc6ff] to-[#4d8eff]' },
                { label: 'Registration', val: `${metrics.funnel[2]}k`, width: '16%', accent: 'from-[#adc6ff] to-[#4d8eff]' },
                { label: 'Paid Enrollment', val: `${metrics.funnel[3]}k`, width: '6%', accent: 'from-[#ffb786] to-[#df7412]' },
              ].map((step) => (
                <div key={step.label}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[#c2c6d6]">{step.label}</span>
                    <span className="text-white font-bold font-mono tabular-nums">{step.val}</span>
                  </div>
                  <div className="h-3 bg-[#31353c] rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${step.accent}`} style={{ width: step.width }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Middle Row: Content Performance Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-[#1c2026] p-5 rounded-xl flex flex-col justify-between">
            <div>
              <span className="material-symbols-outlined text-[#adc6ff] mb-3">avg_pace</span>
              <p className="text-xs text-[#c2c6d6] font-medium">Avg. Watch Time</p>
              <h4 className="text-2xl font-headline font-black text-white tabular-nums mt-1">
                {metrics.watchTime}
              </h4>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#ffb786]">
              <span className="material-symbols-outlined text-xs">trending_up</span>
              <span>8% higher than average</span>
            </div>
          </div>

          <div className="bg-[#1c2026] p-5 rounded-xl flex flex-col justify-between">
            <div>
              <span className="material-symbols-outlined text-[#adc6ff] mb-3">task_alt</span>
              <p className="text-xs text-[#c2c6d6] font-medium">Completion Rate</p>
              <h4 className="text-2xl font-headline font-black text-white tabular-nums mt-1">
                {metrics.completionRate}
              </h4>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#adc6ff]">
              <span className="material-symbols-outlined text-xs">check_circle</span>
              <span>Optimal performance</span>
            </div>
          </div>

          <div className="bg-[#1c2026] p-5 rounded-xl flex flex-col justify-between lg:col-span-2">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-xs text-[#c2c6d6] font-medium">Drop-off Moments</p>
                <h4 className="text-sm font-headline font-bold text-white mt-0.5">
                  Intro to Neural Networks
                </h4>
              </div>
              <span className="text-xs font-bold text-[#ffb4ab] tabular-nums">High Exit @ 12:40</span>
            </div>
            <div className="h-12 bg-[#31353c] rounded-lg flex items-center px-4 gap-4">
              <div className="flex-1 h-1.5 bg-[#424754]/40 rounded-full relative">
                <div className="absolute left-0 top-0 h-full bg-[#adc6ff] w-[65%] rounded-full" />
                <div className="absolute left-[65%] -top-1 h-3.5 w-3.5 bg-[#ffb4ab] border-2 border-[#10141a] rounded-full" />
              </div>
              <span className="text-xs font-mono font-bold text-[#c2c6d6] tabular-nums">Total: 45:00</span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Health Metrics and Cohorts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#1c2026] p-6 rounded-xl flex flex-col">
            <h3 className="text-sm font-headline font-bold text-white mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm text-[#adc6ff]">health_and_safety</span>
              Platform Vitality
            </h3>
            <div className="space-y-5 flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-medium text-[#dfe2eb]">Server Uptime</span>
                </div>
                <span className="text-xs font-bold font-mono text-white tabular-nums">99.98%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-medium text-[#dfe2eb]">API Latency</span>
                </div>
                <span className="text-xs font-bold font-mono text-white tabular-nums">124ms</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#ffb786]" />
                  <span className="text-xs font-medium text-[#dfe2eb]">Error Rate</span>
                </div>
                <span className="text-xs font-bold font-mono text-white tabular-nums">0.04%</span>
              </div>
            </div>
            <div className="mt-8 p-3 bg-[#262a31] rounded-lg border border-[#424754]/20">
              <div className="flex justify-between items-center text-[11px] uppercase tracking-wider font-bold text-[#c2c6d6] mb-2">
                <span>Resource Load</span>
                <span className="tabular-nums">62% Nominal</span>
              </div>
              <div className="h-1.5 bg-[#424754]/30 rounded-full overflow-hidden">
                <div className="h-full bg-[#adc6ff] w-[62%]" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-[#1c2026] rounded-xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-[#424754]/20 flex justify-between items-center">
              <h3 className="text-sm font-headline font-bold text-white">Weekly Enrollment Cohorts</h3>
              <div className="flex gap-4 text-xs text-[#c2c6d6]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#adc6ff]/25" /> New
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#adc6ff]" /> Retained
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#262a31]/60 text-[#c2c6d6]">
                    <th className="px-6 py-4 font-bold uppercase tracking-widest text-[10px]">Cohort Date</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-widest text-[10px]">Size</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-widest text-[10px]">Week 1</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-widest text-[10px]">Week 2</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-widest text-[10px]">Week 4</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-widest text-[10px]">Week 8</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#424754]/15 tabular-nums">
                  {filteredCohorts.map((row) => (
                    <tr key={row.range} className="hover:bg-[#31353c]/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-white">{row.range}</td>
                      <td className="px-6 py-4 text-[#c2c6d6] font-mono">{row.size}</td>
                      {row.weeks.map((pct, i) => (
                        <td
                          key={i}
                          className="px-6 py-4 font-bold text-white font-mono"
                          style={{
                            backgroundColor: `rgba(173, 198, 255, ${0.18 + (pct / 100) * 0.45})`,
                          }}
                        >
                          {pct}%
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* FAB -> Communications (slide_up transition per prompt.txt) */}
      <button
        type="button"
        onClick={() => onNavigate('communications', 'slide_up')}
        aria-label="Open Communications Composer"
        title="New Broadcast Announcement"
        className="fixed bottom-8 right-8 h-14 w-14 rounded-full technical-gradient text-[#00285d] shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"
      >
        <span className="material-symbols-outlined material-symbols-filled text-2xl">add</span>
      </button>
    </AdminShell>
  );
}

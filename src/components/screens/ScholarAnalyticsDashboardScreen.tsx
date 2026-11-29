import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { downloadAnalyticsReportCsv } from '../../utils/fileExports';
import { ScholarOsShell } from '../ScholarOsShell';

type AnalyticsRange = '7d' | '30d' | 'quarter';

const RANGE_PRESETS: Record<
  AnalyticsRange,
  {
    label: string;
    watchTime: string;
    watchDelta: string;
    completionRate: string;
    completionDelta: string;
    churnRate: string;
    churnDelta: string;
    activeEngagement: string;
    activeDelta: string;
    series: { label: string; viewsPct: number; compPct: number; viewsLabel: string; compLabel: string }[];
  }
> = {
  '7d': {
    label: 'Last 7 Days',
    watchTime: '112.6k hrs',
    watchDelta: '+9.4%',
    completionRate: '70.4%',
    completionDelta: '+2.1%',
    churnRate: '2.1%',
    churnDelta: '-0.5%',
    activeEngagement: '11,920',
    activeDelta: '+14%',
    series: [
      { label: 'Mon', viewsPct: 58, compPct: 40, viewsLabel: '16.4k', compLabel: '11.3k' },
      { label: 'Tue', viewsPct: 72, compPct: 51, viewsLabel: '19.8k', compLabel: '13.9k' },
      { label: 'Wed', viewsPct: 65, compPct: 46, viewsLabel: '18.1k', compLabel: '12.6k' },
      { label: 'Thu', viewsPct: 84, compPct: 61, viewsLabel: '23.2k', compLabel: '16.5k' },
      { label: 'Fri', viewsPct: 79, compPct: 56, viewsLabel: '21.7k', compLabel: '15.2k' },
      { label: 'Sat', viewsPct: 91, compPct: 67, viewsLabel: '25.1k', compLabel: '18.4k' },
      { label: 'Sun', viewsPct: 96, compPct: 71, viewsLabel: '26.4k', compLabel: '19.1k' },
    ],
  },
  '30d': {
    label: 'Last 30 Days',
    watchTime: '482.4k hrs',
    watchDelta: '+12.5%',
    completionRate: '68.2%',
    completionDelta: '+3.2%',
    churnRate: '2.4%',
    churnDelta: '-0.8%',
    activeEngagement: '12,842',
    activeDelta: '+18%',
    series: [
      { label: 'W1', viewsPct: 62, compPct: 42, viewsLabel: '98k', compLabel: '66k' },
      { label: 'W2', viewsPct: 74, compPct: 50, viewsLabel: '114k', compLabel: '77k' },
      { label: 'W3', viewsPct: 70, compPct: 49, viewsLabel: '108k', compLabel: '74k' },
      { label: 'W4', viewsPct: 86, compPct: 60, viewsLabel: '132k', compLabel: '91k' },
      { label: 'W5', viewsPct: 82, compPct: 58, viewsLabel: '126k', compLabel: '87k' },
      { label: 'W6', viewsPct: 93, compPct: 65, viewsLabel: '142k', compLabel: '99k' },
      { label: 'Now', viewsPct: 100, compPct: 72, viewsLabel: '154k', compLabel: '108k' },
    ],
  },
  quarter: {
    label: 'Quarter',
    watchTime: '1.42M hrs',
    watchDelta: '+29.1%',
    completionRate: '69.8%',
    completionDelta: '+4.6%',
    churnRate: '1.9%',
    churnDelta: '-1.2%',
    activeEngagement: '16,410',
    activeDelta: '+31%',
    series: [
      { label: 'Jan', viewsPct: 52, compPct: 36, viewsLabel: '310k', compLabel: '214k' },
      { label: 'Feb', viewsPct: 64, compPct: 45, viewsLabel: '382k', compLabel: '268k' },
      { label: 'Mar', viewsPct: 76, compPct: 53, viewsLabel: '454k', compLabel: '316k' },
      { label: 'Apr', viewsPct: 84, compPct: 60, viewsLabel: '496k', compLabel: '352k' },
      { label: 'May', viewsPct: 91, compPct: 66, viewsLabel: '540k', compLabel: '389k' },
      { label: 'Jun', viewsPct: 98, compPct: 73, viewsLabel: '584k', compLabel: '428k' },
    ],
  },
};

const TRENDING_TOPICS = [
  {
    id: 'topic-ai',
    name: 'AI & ML',
    growth: '+42% Growth',
    intensity: 92,
    articles: 184,
    query: 'Quantum',
  },
  {
    id: 'topic-ling',
    name: 'Linguistics',
    growth: '+18% Growth',
    intensity: 76,
    articles: 129,
    query: 'Vellum',
  },
  {
    id: 'topic-econ',
    name: 'Economics',
    growth: '+12% Growth',
    intensity: 61,
    articles: 94,
    query: 'Architecture',
  },
];

const RETENTION_COHORTS = [
  { cohort: 'May 01 - 07', users: '3,412', w1: 100, w2: 84, w3: 76, w4: 71 },
  { cohort: 'Apr 24 - 30', users: '2,980', w1: 100, w2: 81, w3: 72, w4: 67 },
  { cohort: 'Apr 17 - 23', users: '2,745', w1: 100, w2: 79, w3: 69, w4: 64 },
];

const COMPLETION_FUNNEL = [
  { stage: 'Archive Discovery Impressions', count: '124.5k', pct: 100 },
  { stage: 'Manuscript / Episode Opened', count: '42.1k', pct: 68 },
  { stage: 'Deep Reading (>60% Scroll)', count: '18.4k', pct: 44 },
  { stage: 'Citation / Dataset Download', count: '9.2k', pct: 26 },
];

function cohortCellTone(val: number): string {
  if (val >= 95) return 'bg-primary text-on-primary-container';
  if (val >= 80) return 'bg-primary/65 text-on-surface';
  if (val >= 70) return 'bg-primary/40 text-on-surface';
  return 'bg-primary/20 text-on-surface-variant';
}

export const ScholarAnalyticsDashboardScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('topic-ai');

  const preset = RANGE_PRESETS[range];

  const visibleTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TRENDING_TOPICS;
    return TRENDING_TOPICS.filter((t) => t.name.toLowerCase().includes(q));
  }, [searchQuery]);

  const kpiCards = [
    {
      label: 'Total Watch Time',
      value: preset.watchTime,
      delta: preset.watchDelta,
      positive: true,
      icon: 'schedule',
    },
    {
      label: 'Completion Rate',
      value: preset.completionRate,
      delta: preset.completionDelta,
      positive: true,
      icon: 'task_alt',
    },
    {
      label: 'Churn Rate',
      value: preset.churnRate,
      delta: preset.churnDelta,
      positive: true,
      icon: 'trending_down',
    },
    {
      label: 'Active Engagement',
      value: preset.activeEngagement,
      delta: preset.activeDelta,
      positive: true,
      icon: 'groups',
    },
  ];

  return (
    <ScholarOsShell
      activeScreen="analytics"
      sidebarTitle="Scholar"
      sidebarSubtitle="Analytics Pro"
      sidebarIcon="auto_stories"
      topSearchPlaceholder="Search analytics..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
            Okkhor Telemetry &amp; Audience Intelligence
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface mt-0.5">
            Dashboard Overview
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Monitor reading retention, topic velocity, completion funnels, and platform vitality.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-surface-container border border-outline-variant/20">
            {(['7d', '30d', 'quarter'] as AnalyticsRange[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  range === key
                    ? 'bg-primary text-on-primary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {RANGE_PRESETS[key].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              downloadAnalyticsReportCsv({
                rangeLabel: preset.label,
                kpis: kpiCards.map((k) => ({ label: k.label, value: k.value, delta: k.delta })),
                series: preset.series,
                cohorts: RETENTION_COHORTS,
              });
              showToast(`Downloaded Scholar Analytics report (${preset.label}) as CSV.`, 'success');
            }}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">download</span>
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                {kpi.label}
              </span>
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">{kpi.icon}</span>
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface">
                {kpi.value}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                {kpi.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row: 2/3 Engagement Trends + 1/3 Trending Topics Heatmap */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        <section className="xl:col-span-8 p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                Engagement Trends
              </h2>
              <p className="text-xs text-on-surface-variant">
                Article views vs verified reading completions ({preset.label})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                Views
              </span>
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-sm bg-tertiary" />
                Completions
              </span>
            </div>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-4">
            {preset.series.map((pt) => (
              <div
                key={pt.label}
                className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
              >
                <div className="w-full flex-1 flex items-end justify-center gap-1.5 px-1">
                  <div
                    title={`${pt.label} Views: ${pt.viewsLabel}`}
                    style={{ height: `${pt.viewsPct}%` }}
                    className="w-1/2 max-w-[26px] rounded-t-lg bg-primary/80 group-hover:bg-primary transition-all"
                  />
                  <div
                    title={`${pt.label} Completions: ${pt.compLabel}`}
                    style={{ height: `${pt.compPct}%` }}
                    className="w-1/2 max-w-[26px] rounded-t-lg bg-tertiary/80 group-hover:bg-tertiary transition-all"
                  />
                </div>
                <div className="text-center">
                  <div className="text-[11px] font-bold text-on-surface">{pt.label}</div>
                  <div className="text-[10px] text-on-surface-variant">{pt.viewsLabel}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Trending Topics Heatmap */}
        <section className="xl:col-span-4 p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Trending Topics Heatmap
                </h2>
                <p className="text-xs text-on-surface-variant">Fastest accelerating disciplines</p>
              </div>
              <span className="material-symbols-outlined text-tertiary">local_fire_department</span>
            </div>

            <div className="space-y-3">
              {visibleTopics.map((topic) => {
                const selected = topic.id === selectedTopicId;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      selected
                        ? 'bg-primary/10 border-primary/45'
                        : 'bg-surface-container-high/55 border-outline-variant/20 hover:border-outline-variant/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-headline font-bold text-sm text-on-surface">
                        {topic.name}
                      </span>
                      <span className="text-xs font-extrabold text-emerald-400">
                        {topic.growth}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-container-lowest overflow-hidden mb-1.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-tertiary"
                        style={{ width: `${topic.intensity}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                      <span>{topic.articles} active manuscripts</span>
                      <span>Index {topic.intensity}/100</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const active = TRENDING_TOPICS.find((t) => t.id === selectedTopicId);
              navigate('explore', {
                transition: 'push',
                filterQuery: active?.query ?? '',
              });
            }}
            className="mt-4 w-full py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-primary hover:bg-primary/10 transition-colors flex items-center justify-center gap-1.5"
          >
            <span>Explore Selected Topic in Archive</span>
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        </section>
      </div>

      {/* Retention Cohorts & Completion Funnel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        {/* Retention Cohorts Table */}
        <section className="xl:col-span-7 p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                Retention Cohorts
              </h2>
              <p className="text-xs text-on-surface-variant">
                Weekly returning reader persistence by signup cohort
              </p>
            </div>
            <span className="text-[11px] font-bold text-primary">4-Week Window</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-on-surface-variant">
                  <th className="py-2 pr-3 font-bold">Cohort</th>
                  <th className="py-2 px-2 font-bold">Scholars</th>
                  <th className="py-2 px-1.5 text-center font-bold">Week 1</th>
                  <th className="py-2 px-1.5 text-center font-bold">Week 2</th>
                  <th className="py-2 px-1.5 text-center font-bold">Week 3</th>
                  <th className="py-2 pl-1.5 text-center font-bold">Week 4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15">
                {RETENTION_COHORTS.map((row) => (
                  <tr key={row.cohort}>
                    <td className="py-3 pr-3 font-semibold text-on-surface whitespace-nowrap">
                      {row.cohort}
                    </td>
                    <td className="py-3 px-2 font-mono text-on-surface-variant">{row.users}</td>
                    {[row.w1, row.w2, row.w3, row.w4].map((val, idx) => (
                      <td key={idx} className="py-2 px-1">
                        <div
                          className={`rounded-lg py-2 text-center font-bold ${cohortCellTone(val)}`}
                        >
                          {val}%
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Completion Funnel */}
        <section className="xl:col-span-5 p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                Completion Funnel
              </h2>
              <p className="text-xs text-on-surface-variant">Discovery to verified citation</p>
            </div>
            <span className="material-symbols-outlined text-primary">filter_alt</span>
          </div>

          <div className="space-y-4">
            {COMPLETION_FUNNEL.map((step, idx) => (
              <div key={step.stage}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-on-surface">
                    {idx + 1}. {step.stage}
                  </span>
                  <span className="font-headline font-extrabold text-primary">{step.count}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-tertiary transition-all"
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Platform Vitality Monitoring Footer Card */}
      <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">monitoring</span>
            </div>
            <div>
              <h2 className="font-headline font-bold text-sm sm:text-base text-on-surface">
                Platform Vitality Monitoring
              </h2>
              <p className="text-xs text-on-surface-variant">
                Global CDN edge nodes &amp; manuscript streaming pipeline health
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-8">
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-on-surface-variant">
                System Uptime
              </div>
              <div className="font-headline text-lg font-extrabold text-emerald-400">99.998%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-on-surface-variant">
                API Latency
              </div>
              <div className="font-headline text-lg font-extrabold text-on-surface">124ms</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-on-surface-variant">
                Global Error Rate
              </div>
              <div className="font-headline text-lg font-extrabold text-primary">0.04%</div>
            </div>
          </div>
        </div>
      </section>
    </ScholarOsShell>
  );
};

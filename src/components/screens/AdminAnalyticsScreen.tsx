import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { buildCsv, downloadFile } from '../../utils/fileExports';
import { AdminPanelShell } from '../AdminPanelShell';

interface RetentionPoint {
  week: string;
  retention: number;
  churn: number;
}

const RETENTION_DATA: Record<'30d' | '90d', RetentionPoint[]> = {
  '30d': [
    { week: 'W1', retention: 96, churn: 4 },
    { week: 'W2', retention: 91, churn: 5 },
    { week: 'W3', retention: 86, churn: 5 },
    { week: 'W4', retention: 83, churn: 3 },
    { week: 'W5', retention: 81, churn: 2 },
    { week: 'W6', retention: 79, churn: 2 },
  ],
  '90d': [
    { week: 'M1', retention: 94, churn: 6 },
    { week: 'M2', retention: 87, churn: 7 },
    { week: 'M3', retention: 82, churn: 5 },
    { week: 'M4', retention: 78, churn: 4 },
    { week: 'M5', retention: 76, churn: 2 },
    { week: 'M6', retention: 74, churn: 2 },
  ],
};

const COHORT_ROWS = [
  { cohort: 'Week of Oct 06', learners: 2840, w1: 94, w2: 86, w3: 81, w4: 77 },
  { cohort: 'Week of Oct 13', learners: 3120, w1: 95, w2: 88, w3: 83, w4: 79 },
  { cohort: 'Week of Oct 20', learners: 3490, w1: 96, w2: 90, w3: 85, w4: 81 },
  { cohort: 'Week of Oct 27', learners: 3810, w1: 97, w2: 91, w3: 87, w4: 84 },
];

const FUNNEL_STEPS = [
  { stage: 'Platform Visitors', count: '148,200', rate: 100 },
  { stage: 'Account Sign-ups', count: '38,530', rate: 26 },
  { stage: 'First Course Enrolled', count: '21,940', rate: 15 },
  { stage: 'Paid Scholar Pass', count: '9,480', rate: 6.4 },
];

export const AdminAnalyticsScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const [range, setRange] = useState<'30d' | '90d'>('30d');
  const [contentType, setContentType] = useState<'All' | 'Monographs' | 'Audio Lectures' | 'Datasets'>('All');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const base = RETENTION_DATA[range];
    const offset = contentType === 'Monographs' ? 2 : contentType === 'Audio Lectures' ? 1 : contentType === 'Datasets' ? -2 : 0;
    return base.map((p) => ({
      ...p,
      retention: Math.min(99, Math.max(50, p.retention + offset)),
    }));
  }, [range, contentType]);

  const handleExportCsv = () => {
    const csv = buildCsv(
      ['Period', 'Content Scope', 'Retention (%)', 'Churn (%)'],
      series.map((row) => [row.week, contentType, String(row.retention), String(row.churn)])
    );
    downloadFile(`okkhor-platform-analytics-${range}.csv`, csv, 'text/csv;charset=utf-8;');
    showToast(`Exported ${range.toUpperCase()} platform retention & cohort CSV.`, 'info');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-analytics"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Platform Analytics"
      sidebarIcon="monitoring"
    >
      {/* Header + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Platform Governance / Platform Analytics
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Platform Analytics &amp; Retention Intelligence
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Monitor learner retention curves, acquisition conversion, content completion, and infrastructure vitality.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-xl bg-surface-container-high border border-outline-variant/25 p-1">
            {(['30d', '90d'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  range === opt
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {opt === '30d' ? 'Last 30 Days' : 'Last 90 Days'}
              </button>
            ))}
          </div>

          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value as typeof contentType)}
            aria-label="Filter content type"
            className="px-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="All">All Formats</option>
            <option value="Monographs">Monographs</option>
            <option value="Audio Lectures">Audio Lectures</option>
            <option value="Datasets">Datasets</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base">download</span>
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('admin-communications', { transition: 'none' })}
            className="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base">campaign</span>
            <span>Broadcast Center</span>
          </button>
        </div>
      </div>

      {/* Row 1: Retention Curve + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        <div className="lg:col-span-7 bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-headline text-base font-bold text-on-surface">
                Learner Retention &amp; Churn Curve
              </h2>
              <p className="text-xs text-on-surface-variant">
                Scope: {contentType} · {range === '30d' ? 'Weekly Cohorts' : 'Monthly Cohorts'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-extrabold text-primary tabular-nums">
                {series[series.length - 1]?.retention}%
              </p>
              <p className="text-[11px] text-on-surface-variant">Current Retention</p>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 pt-4 px-2">
            {series.map((point, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <div
                  key={point.week}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end cursor-pointer"
                >
                  <div
                    className={`text-[11px] font-bold tabular-nums transition-opacity ${
                      isHovered ? 'text-primary opacity-100' : 'text-on-surface-variant opacity-80'
                    }`}
                  >
                    {point.retention}%
                  </div>
                  <div className="w-full max-w-[48px] bg-surface-container-lowest rounded-t-xl h-36 flex items-end overflow-hidden border border-outline-variant/15">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        isHovered ? 'bg-tertiary' : 'bg-primary'
                      }`}
                      style={{ height: `${point.retention}%` }}
                    />
                  </div>
                  <div className="text-center">
                    <span className="text-xs font-bold text-on-surface block">{point.week}</span>
                    <span className="text-[10px] text-on-surface-variant tabular-nums">
                      -{point.churn}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Acquisition Conversion Funnel */}
        <div className="lg:col-span-5 bg-surface-container rounded-2xl border border-outline-variant/20 p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-headline text-base font-bold text-on-surface mb-1">
              Acquisition Conversion Funnel
            </h2>
            <p className="text-xs text-on-surface-variant mb-5">
              Visitor-to-Subscriber progression across Okkhor channels
            </p>

            <div className="space-y-4">
              {FUNNEL_STEPS.map((step) => (
                <div key={step.stage}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-on-surface">{step.stage}</span>
                    <span className="font-bold text-on-surface tabular-nums">
                      {step.count}{' '}
                      <span className="text-on-surface-variant font-normal">({step.rate}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-surface-container-lowest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.max(step.rate, 8)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-outline-variant/20 flex items-center justify-between text-xs">
            <span className="text-on-surface-variant">Paid Conversion Lift (30d)</span>
            <span className="font-bold text-tertiary tabular-nums">+1.8% vs Benchmark</span>
          </div>
        </div>
      </div>

      {/* Row 2: Content Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <p className="text-xs font-semibold text-on-surface-variant">Avg. Watch / Study Time</p>
          <p className="font-headline text-2xl font-extrabold text-on-surface mt-1.5 tabular-nums">
            42m 18s
          </p>
          <p className="text-xs font-semibold text-tertiary mt-1 tabular-nums">+6m 12s per session</p>
        </div>

        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <p className="text-xs font-semibold text-on-surface-variant">Curriculum Completion Rate</p>
          <p className="font-headline text-2xl font-extrabold text-on-surface mt-1.5 tabular-nums">
            74.6%
          </p>
          <p className="text-xs text-on-surface-variant mt-1">
            Highest in Epigraphy &amp; South Asian Economics
          </p>
        </div>

        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant mb-2">
            <span>Lecture Drop-off Timeline</span>
            <span className="font-bold text-on-surface tabular-nums">Peak at 28m</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 mt-3">
            {[96, 88, 79, 64, 58].map((pct, i) => (
              <div key={i} className="space-y-1 text-center">
                <div className="h-10 rounded-lg bg-surface-container-lowest flex items-end overflow-hidden">
                  <div
                    className="w-full bg-primary/80 rounded-t"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-on-surface-variant tabular-nums">
                  {(i + 1) * 10}m
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Platform Vitality + Weekly Enrollment Cohorts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-4 bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <h2 className="font-headline text-base font-bold text-on-surface mb-1">
            Platform Vitality
          </h2>
          <p className="text-xs text-on-surface-variant mb-4">
            Core service health across Dhaka &amp; Singapore edge nodes
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/15">
              <p className="text-[11px] text-on-surface-variant">API Uptime</p>
              <p className="font-headline text-xl font-extrabold text-tertiary mt-1 tabular-nums">
                99.98%
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/15">
              <p className="text-[11px] text-on-surface-variant">P95 Latency</p>
              <p className="font-headline text-xl font-extrabold text-on-surface mt-1 tabular-nums">
                84ms
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/15">
              <p className="text-[11px] text-on-surface-variant">Error Rate</p>
              <p className="font-headline text-xl font-extrabold text-on-surface mt-1 tabular-nums">
                0.04%
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/15">
              <p className="text-[11px] text-on-surface-variant">Compute Load</p>
              <p className="font-headline text-xl font-extrabold text-primary mt-1 tabular-nums">
                41%
              </p>
            </div>
          </div>
        </div>

        <div className="xl:col-span-8 bg-surface-container rounded-2xl border border-outline-variant/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Weekly Enrollment Cohorts
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Percentage of enrolled learners returning across weeks 1 through 4
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-high/50 border-b border-outline-variant/20 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  <th className="py-3 px-5">Cohort</th>
                  <th className="py-3 px-4 text-right">Learners</th>
                  <th className="py-3 px-4 text-center">Week 1</th>
                  <th className="py-3 px-4 text-center">Week 2</th>
                  <th className="py-3 px-4 text-center">Week 3</th>
                  <th className="py-3 px-4 text-center">Week 4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-xs">
                {COHORT_ROWS.map((row) => (
                  <tr key={row.cohort} className="hover:bg-surface-container-high/30">
                    <td className="py-3 px-5 font-semibold text-on-surface">{row.cohort}</td>
                    <td className="py-3 px-4 text-right font-bold text-on-surface tabular-nums">
                      {row.learners.toLocaleString()}
                    </td>
                    {[row.w1, row.w2, row.w3, row.w4].map((val, i) => (
                      <td key={i} className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block w-14 py-1 rounded-lg font-bold tabular-nums ${
                            val >= 90
                              ? 'bg-primary/25 text-primary'
                              : val >= 82
                                ? 'bg-primary/15 text-on-surface'
                                : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {val}%
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminPanelShell>
  );
};

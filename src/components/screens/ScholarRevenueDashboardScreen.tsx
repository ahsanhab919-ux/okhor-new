import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ScholarOsShell } from '../ScholarOsShell';

type RevenueTimeframe = 'realtime' | '30d' | 'yearly';

const TIMEFRAME_DATA: Record<
  RevenueTimeframe,
  {
    label: string;
    growthDelta: string;
    scholarsCount: string;
    retention: string;
    churn: string;
    netGrowth: string;
    multiplier: number;
    bars: { label: string; pct: number; value: string }[];
  }
> = {
  realtime: {
    label: 'Real-time',
    growthDelta: '+12.5%',
    scholarsCount: '8,422',
    retention: '94.2%',
    churn: '1.8%',
    netGrowth: '+122',
    multiplier: 1,
    bars: [
      { label: 'Mon', pct: 46, value: '1,120' },
      { label: 'Tue', pct: 62, value: '1,340' },
      { label: 'Wed', pct: 55, value: '1,210' },
      { label: 'Thu', pct: 74, value: '1,580' },
      { label: 'Fri', pct: 68, value: '1,420' },
      { label: 'Sat', pct: 86, value: '1,790' },
      { label: 'Sun', pct: 94, value: '1,962' },
    ],
  },
  '30d': {
    label: '30 Days',
    growthDelta: '+18.4%',
    scholarsCount: '9,140',
    retention: '95.1%',
    churn: '1.5%',
    netGrowth: '+418',
    multiplier: 1.35,
    bars: [
      { label: 'W1', pct: 58, value: '2,100' },
      { label: 'W2', pct: 66, value: '2,280' },
      { label: 'W3', pct: 78, value: '2,410' },
      { label: 'W4', pct: 91, value: '2,760' },
      { label: 'W5', pct: 84, value: '2,590' },
      { label: 'W6', pct: 95, value: '2,890' },
      { label: 'Now', pct: 100, value: '3,040' },
    ],
  },
  yearly: {
    label: 'Yearly',
    growthDelta: '+64.2%',
    scholarsCount: '14,890',
    retention: '96.4%',
    churn: '1.1%',
    netGrowth: '+3,410',
    multiplier: 4.2,
    bars: [
      { label: 'Q1', pct: 44, value: '$9.2k' },
      { label: 'Q2', pct: 59, value: '$11.8k' },
      { label: 'Q3', pct: 71, value: '$14.1k' },
      { label: 'Q4', pct: 85, value: '$16.9k' },
      { label: 'Q1*', pct: 79, value: '$15.4k' },
      { label: 'Q2*', pct: 92, value: '$18.7k' },
      { label: 'YTD', pct: 100, value: '$21.4k' },
    ],
  },
};

const TOP_CONTRIBUTIONS = [
  { name: 'Dr. Aris Thorne', institution: 'Oxford Linguistics Chair', amount: '+$1,200', initials: 'AT' },
  { name: 'Julian K. Ross', institution: 'MIT Computational Media', amount: '+$890', initials: 'JR' },
  { name: 'Prof. Elena Vance', institution: 'ETH Zurich AI Lab', amount: '+$450', initials: 'EV' },
];

export const ScholarRevenueDashboardScreen: React.FC = () => {
  const { walletSummary, publishedAssetMetrics, navigate, showToast } = useApp();

  const [timeframe, setTimeframe] = useState<RevenueTimeframe>('realtime');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [corporateCardEnabled, setCorporateCardEnabled] = useState<boolean>(false);

  const activeData = TIMEFRAME_DATA[timeframe];

  const categories = useMemo(() => {
    const unique = Array.from(new Set(publishedAssetMetrics.map((m) => m.category)));
    return ['ALL', ...unique];
  }, [publishedAssetMetrics]);

  const filteredMetrics = useMemo(() => {
    if (categoryFilter === 'ALL') return publishedAssetMetrics;
    return publishedAssetMetrics.filter((m) => m.category === categoryFilter);
  }, [publishedAssetMetrics, categoryFilter]);

  return (
    <ScholarOsShell
      activeScreen="revenue"
      sidebarTitle="Okkhor Scholar"
      sidebarSubtitle="Enterprise Creator"
      sidebarIcon="account_balance"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
            Creator Earnings &amp; Licensing
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface mt-0.5">
            Monetization Command Center
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Real-time scholar subscriptions, dataset licensing yields, and payout routing.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-surface-container border border-outline-variant/20 self-start md:self-auto">
          {(['realtime', '30d', 'yearly'] as RevenueTimeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                timeframe === tf
                  ? 'bg-primary text-on-primary-container shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {TIMEFRAME_DATA[tf].label}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3-Card Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Net Balance Card */}
        <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Net Available Balance
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                {activeData.growthDelta}
              </span>
            </div>
            <div className="font-headline text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              $
              {walletSummary.availableBalance.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <p className="text-xs text-on-surface-variant mt-2">
              +${walletSummary.pendingClearance.toLocaleString('en-US', { minimumFractionDigits: 2 })}{' '}
              pending institutional clearance
            </p>
          </div>

          <div className="flex items-center gap-2.5 mt-6">
            <button
              type="button"
              onClick={() => navigate('wallet', { transition: 'push' })}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">account_balance_wallet</span>
              <span>Withdraw Funds</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('creator-studio', { transition: 'slide_up' })}
              className="py-2.5 px-3.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors"
            >
              New Asset
            </button>
          </div>
        </section>

        {/* Active Scholars Growth Chart */}
        <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Active Scholars
              </span>
              <div className="font-headline text-3xl font-extrabold text-on-surface mt-1">
                {activeData.scholarsCount}
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold">
              {activeData.netGrowth} new
            </span>
          </div>

          {/* 7-Bar Growth Chart */}
          <div className="flex items-end justify-between gap-2 h-24 mt-4 pt-2">
            {activeData.bars.map((bar, idx) => (
              <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                <div className="w-full relative flex-1 flex items-end">
                  <div
                    title={`${bar.label}: ${bar.value}`}
                    style={{ height: `${bar.pct}%` }}
                    className={`w-full rounded-t-lg transition-all ${
                      idx === activeData.bars.length - 1
                        ? 'bg-gradient-to-t from-primary to-tertiary'
                        : 'bg-primary/35 group-hover:bg-primary/70'
                    }`}
                  />
                </div>
                <span className="text-[10px] font-semibold text-on-surface-variant">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 mt-3 border-t border-outline-variant/15 text-center">
            <div>
              <div className="text-[10px] text-on-surface-variant uppercase font-bold">Retention</div>
              <div className="text-xs font-extrabold text-emerald-400">{activeData.retention}</div>
            </div>
            <div>
              <div className="text-[10px] text-on-surface-variant uppercase font-bold">Churn</div>
              <div className="text-xs font-extrabold text-on-surface">{activeData.churn}</div>
            </div>
            <div>
              <div className="text-[10px] text-on-surface-variant uppercase font-bold">Growth</div>
              <div className="text-xs font-extrabold text-primary">{activeData.netGrowth}</div>
            </div>
          </div>
        </section>

        {/* Payout Method Verified Card */}
        <section className="p-6 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Payout Methods
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                <span className="material-symbols-outlined text-sm">verified</span>
                Verified
              </span>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-surface-container-high border border-primary/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-lg">account_balance</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-on-surface truncate">
                      Global Savings Bank
                    </div>
                    <div className="text-[11px] text-on-surface-variant font-mono">
                      •••• 9102 • Primary
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                  ACTIVE
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-high/50 border border-outline-variant/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-tertiary/15 text-tertiary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-lg">credit_card</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-on-surface truncate">Visa Corporate</div>
                    <div className="text-[11px] text-on-surface-variant font-mono">
                      •••• 4412 • Instant Push
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCorporateCardEnabled((v) => !v);
                    showToast(
                      corporateCardEnabled
                        ? 'Disabled Visa Corporate fallback routing.'
                        : 'Enabled Visa Corporate instant payout routing.',
                      'info'
                    );
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    corporateCardEnabled
                      ? 'bg-primary text-on-primary-container'
                      : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {corporateCardEnabled ? 'Enabled' : 'Enable'}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('wallet', { transition: 'push' })}
            className="mt-4 w-full py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors"
          >
            Manage Bank Details
          </button>
        </section>
      </div>

      {/* Bottom 12-Col Row: Published Asset Performance + Scholar Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 8-Col Published Asset Performance */}
        <section className="xl:col-span-8 rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
          <div className="p-5 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">
                Published Asset Performance
              </h2>
              <p className="text-xs text-on-surface-variant">
                Synced directly with Content Creator Studio &amp; Vault releases
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    categoryFilter === cat
                      ? 'bg-primary/15 text-primary border border-primary/30'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container-lowest/30">
                  <th className="py-3.5 pl-5 pr-3">Published Asset</th>
                  <th className="py-3.5 px-3">Category</th>
                  <th className="py-3.5 px-3 text-right">Views</th>
                  <th className="py-3.5 px-3 text-right">Conv. Rate</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Yield</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-sm">
                {filteredMetrics.map((item) => {
                  const scaledEarnings = item.earnings * activeData.multiplier;
                  return (
                    <tr key={item.id} className="hover:bg-surface-container-high/45 transition-colors">
                      <td className="py-4 pl-5 pr-3">
                        <div className="font-semibold text-on-surface">{item.name}</div>
                        <div className="text-[11px] text-on-surface-variant">
                          {item.typeLabel} • <span className="font-mono">{item.code}</span>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-surface-container-high text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-4 px-3 text-right font-mono text-xs text-on-surface">
                        {Math.round(item.views * activeData.multiplier).toLocaleString()}
                      </td>
                      <td className="py-4 px-3 text-right">
                        <span className="text-xs font-bold text-primary">
                          {item.conversionRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-4 pl-3 pr-5 text-right font-headline font-extrabold text-emerald-400">
                        $
                        {scaledEarnings.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4-Col Scholar Insights & Top Contributions */}
        <aside className="xl:col-span-4 flex flex-col gap-6">
          <section className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-headline font-bold text-base text-on-surface">
                Scholar Insights
              </h2>
              <span className="material-symbols-outlined text-primary">insights</span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed mb-4">
              Bilingual research packages with companion CSV datasets convert{' '}
              <strong className="text-on-surface">2.8× higher</strong> among institutional library
              subscribers than standalone PDFs.
            </p>
            <button
              type="button"
              onClick={() => navigate('analytics', { transition: 'push' })}
              className="w-full py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary/25 transition-colors"
            >
              Inspect Engagement Funnel
            </button>
          </section>

          <section className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20 flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline font-bold text-base text-on-surface">
                Top Contributions
              </h2>
              <span className="text-[11px] font-bold text-on-surface-variant">Institutional</span>
            </div>
            <div className="space-y-3">
              {TOP_CONTRIBUTIONS.map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-container-high/55 border border-outline-variant/15"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-primary/15 text-primary font-headline font-bold text-xs flex items-center justify-center shrink-0">
                      {c.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-on-surface truncate">{c.name}</div>
                      <div className="text-[11px] text-on-surface-variant truncate">
                        {c.institution}
                      </div>
                    </div>
                  </div>
                  <span className="font-headline font-extrabold text-xs text-emerald-400 shrink-0">
                    {c.amount}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </ScholarOsShell>
  );
};

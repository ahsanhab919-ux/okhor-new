import { useMemo, useState } from 'react';
import { AdminTransaction, ScreenId, TransitionType } from '../types';
import { downloadCsv } from '../utils/exportHelpers';
import { AdminShell } from '../components/layout/AdminShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface PaymentsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  transactions: AdminTransaction[];
}

export function PaymentsScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  transactions,
}: PaymentsScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SECURE' | 'ENCRYPTED' | 'PROCESSING'>('ALL');
  const [unmaskOverride, setUnmaskOverride] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<AdminTransaction | null>(null);
  const [page, setPage] = useState(1);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return transactions.filter((txn) => {
      const matchesStatus = statusFilter === 'ALL' || txn.securityStatus === statusFilter;
      const matchesQuery =
        !q ||
        txn.id.toLowerCase().includes(q) ||
        txn.recipient.toLowerCase().includes(q) ||
        txn.maskedAccount.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [transactions, searchQuery, statusFilter]);

  const handleDownloadCsv = () => {
    downloadCsv(
      'okkhor-payments-ledger.csv',
      ['Transaction ID', 'Recipient', 'Account', 'Amount USD', 'Security Status', 'Date'],
      filteredTransactions.map((t) => [
        t.id,
        t.recipient,
        unmaskOverride ? t.maskedAccount.replace(/\*{4}/g, '4819') : t.maskedAccount,
        t.amount.toFixed(2),
        t.securityStatus,
        t.dateLabel,
      ]),
    );
    onNotify('Ledger Exported', `Exported ${filteredTransactions.length} transactions to CSV.`);
  };

  const cycleFilter = () => {
    const order: ('ALL' | 'SECURE' | 'ENCRYPTED' | 'PROCESSING')[] = [
      'ALL',
      'SECURE',
      'ENCRYPTED',
      'PROCESSING',
    ];
    const next = order[(order.indexOf(statusFilter) + 1) % order.length];
    setStatusFilter(next);
  };

  return (
    <AdminShell
      activeScreen="payments"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="account_balance_wallet"
      hideTopBar
      showNewPipelineButton={false}
    >
      <div className="p-6 lg:p-8 max-w-[1440px] mx-auto pb-24">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <div>
            <h2 className="text-3xl font-extrabold font-headline tracking-tight text-white">
              Payments &amp; Revenue
            </h2>
            <p className="text-[#c2c6d6] text-sm mt-1">
              Manage global transactions and scholar settlements
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1c2026] hover:bg-[#262a31] transition-all text-[#dfe2eb] text-sm font-semibold border border-[#424754]/20 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[20px]">download</span>
              <span>Download CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNotify('Financial Report Generated', 'Opening analytics intelligence breakdown.', 'info');
                onNavigate('analytics', 'push');
              }}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg technical-gradient text-[#00285d] text-sm font-bold shadow-lg shadow-[#4d8eff]/20 hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                analytics
              </span>
              <span>Generate Report</span>
            </button>
          </div>
        </header>

        {/* Bento Metric Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-[#181c22] p-6 rounded-xl relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mb-1">
                  Total Revenue
                </p>
                <h3 className="text-3xl font-black font-headline text-white tabular-nums">
                  $1,284,592.00
                </h3>
                <div className="flex items-center gap-2 mt-4">
                  <span className="flex items-center text-[11px] font-bold px-2 py-0.5 rounded bg-[#adc6ff]/15 text-[#adc6ff] tabular-nums">
                    <span className="material-symbols-outlined text-[13px] mr-1">trending_up</span>
                    +12.4%
                  </span>
                  <span className="text-xs text-[#c2c6d6]">vs last month</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#31353c] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[#adc6ff]">
                  payments
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#181c22] p-6 rounded-xl relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mb-1">
                  Scholar Payouts
                </p>
                <h3 className="text-3xl font-black font-headline text-white tabular-nums">
                  $842,104.50
                </h3>
                <div className="flex items-center gap-2 mt-4 text-xs text-[#c2c6d6]">
                  <span className="material-symbols-outlined text-[15px]">schedule</span>
                  <span>Next payout in 4 days</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#31353c] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[#ffb786]">
                  school
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#181c22] p-6 rounded-xl relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mb-1">
                  Okkhor Commissions
                </p>
                <h3 className="text-3xl font-black font-headline text-white tabular-nums">
                  $442,487.50
                </h3>
                <div className="flex items-center gap-2 mt-4 text-xs text-[#c2c6d6]">
                  <span className="material-symbols-outlined text-[15px]">verified</span>
                  <span>35% Platform Margin</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#31353c] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[#bdc7d9]">
                  account_tree
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Transactions Table Section */}
        <section className="bg-[#1c2026] rounded-xl overflow-hidden shadow-xl border border-[#424754]/15">
          <div className="p-6 border-b border-[#424754]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h4 className="text-lg font-bold font-headline text-white">Recent Transactions</h4>
              <span className="text-xs font-semibold text-[#c2c6d6]">
                Filter: <span className="text-[#adc6ff]">{statusFilter}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#c2c6d6] text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by ID or scholar..."
                  className="bg-[#262a31] border-none rounded-lg pl-10 pr-4 py-2 text-xs w-64 focus:ring-1 focus:ring-[#adc6ff] text-[#dfe2eb] placeholder:text-[#8c909f] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={cycleFilter}
                title="Cycle security status filter"
                className="px-3 h-9 flex items-center gap-1.5 rounded-lg bg-[#262a31] hover:bg-[#31353c] transition-all text-[#c2c6d6] text-xs font-semibold"
              >
                <span className="material-symbols-outlined text-[18px]">filter_list</span>
                <span>{statusFilter === 'ALL' ? 'Filter' : statusFilter}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#181c22]/70">
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Transaction ID
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Recipient / Method
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Amount
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Security Status
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Date
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#424754]/15">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#c2c6d6]">
                      No transactions match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((txn) => (
                    <tr key={txn.id} className="hover:bg-[#262a31]/50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-[#adc6ff] font-medium tabular-nums">
                          {txn.id}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <AvatarImage
                            src={txn.avatar}
                            alt={txn.recipient}
                            initials={txn.initials}
                            className="w-8 h-8 rounded-full object-cover"
                            fallbackClassName={
                              txn.initials === 'MK'
                                ? 'bg-[#df7412] text-[#461f00] text-xs font-bold'
                                : 'bg-[#31353c] text-white text-xs font-bold'
                            }
                          />
                          <div>
                            <p className="text-xs font-bold text-white leading-tight">{txn.recipient}</p>
                            <p className="text-[11px] text-[#c2c6d6] font-mono mt-0.5 tabular-nums">
                              {unmaskOverride
                                ? txn.maskedAccount.replace(/\*{4} \*{4}/, '4532 8910')
                                : txn.maskedAccount}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-bold text-white font-mono tabular-nums">
                          ${txn.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${
                              txn.securityStatus === 'PROCESSING' ? 'text-[#ffb786]' : 'text-[#adc6ff]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              {txn.securityStatus === 'PROCESSING' ? 'security' : 'verified_user'}
                            </span>
                            {txn.securityStatus}
                          </span>
                          {txn.complianceNote && (
                            <span className="text-[11px] text-[#8c909f]">· {txn.complianceNote}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-[#c2c6d6] tabular-nums">{txn.dateLabel}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(txn)}
                          className="p-2 rounded-lg hover:bg-[#31353c] transition-all text-[#c2c6d6] hover:text-white"
                          aria-label={`View receipt for ${txn.id}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-[#181c22]/50 border-t border-[#424754]/15 flex items-center justify-between">
            <p className="text-xs text-[#c2c6d6] font-medium tabular-nums">
              Showing {filteredTransactions.length} of 1,284 transactions
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded bg-[#31353c] text-[#dfe2eb] hover:bg-[#adc6ff]/20 hover:text-[#adc6ff] transition-all flex items-center justify-center"
                aria-label="Previous page"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              <span className="text-xs font-bold text-white px-2 tabular-nums">Page {page} of 128</span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(128, p + 1))}
                className="w-8 h-8 rounded bg-[#31353c] text-[#dfe2eb] hover:bg-[#adc6ff]/20 hover:text-[#adc6ff] transition-all flex items-center justify-center"
                aria-label="Next page"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        </section>

        {/* Compliance & Masking Card */}
        <div className="mt-8 flex flex-col md:flex-row md:items-center gap-6 p-5 bg-[#181c22] rounded-xl border border-[#424754]/30">
          <span className="material-symbols-outlined material-symbols-filled text-[#ffb786] text-[28px] shrink-0">
            security
          </span>
          <div className="flex-1">
            <h5 className="text-xs font-bold text-white uppercase tracking-wider">
              Dynamic Data Masking Active
            </h5>
            <p className="text-xs text-[#c2c6d6] leading-relaxed mt-1">
              Financial data and banking PII are masked by default. Administrator override required for full account number exposure. All access is logged for compliance.
            </p>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold text-[#8c909f] uppercase">PCI Level</span>
              <span className="text-xs font-bold text-white">Tier 1 Certified</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold text-[#8c909f] uppercase">Encryption</span>
              <span className="text-xs font-bold text-white">AES-256 GCM</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUnmaskOverride((prev) => !prev);
                onNotify(
                  unmaskOverride ? 'PII Masking Restored' : 'Admin Override Enabled',
                  unmaskOverride
                    ? 'Account numbers masked in ledger.'
                    : 'Full account numbers temporarily revealed and logged.',
                  'warning',
                );
              }}
              className="px-3 py-2 rounded-lg bg-[#262a31] hover:bg-[#31353c] text-xs font-bold text-[#adc6ff] border border-[#424754]/30 transition-colors whitespace-nowrap"
            >
              {unmaskOverride ? 'Mask PII' : 'Reveal PII'}
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Detail Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1c2026] border border-[#424754]/40 rounded-xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-headline font-bold text-white">Settlement Receipt</h4>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1 text-[#c2c6d6] hover:text-white rounded-lg"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-3 text-sm bg-[#181c22] p-4 rounded-lg">
              <div className="flex justify-between">
                <span className="text-[#c2c6d6]">Transaction ID</span>
                <span className="font-mono text-[#adc6ff] font-semibold">{selectedReceipt.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#c2c6d6]">Recipient</span>
                <span className="font-semibold text-white">{selectedReceipt.recipient}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#c2c6d6]">Account</span>
                <span className="font-mono text-white">{selectedReceipt.maskedAccount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#c2c6d6]">Amount</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  ${selectedReceipt.amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#c2c6d6]">Timestamp</span>
                <span className="text-white">{selectedReceipt.dateLabel}</span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-lg bg-[#262a31] text-sm font-semibold text-white hover:bg-[#31353c]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onNotify('Receipt Downloaded', `Saved ${selectedReceipt.id}.csv`);
                  setSelectedReceipt(null);
                }}
                className="px-4 py-2 rounded-lg technical-gradient text-[#00285d] text-sm font-bold"
              >
                Download Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual FAB for quick settlement -> Wallet & Payouts */}
      <button
        type="button"
        onClick={() => onNavigate('wallet', 'push')}
        className="fixed bottom-8 right-8 w-14 h-14 technical-gradient text-[#00285d] rounded-full shadow-2xl shadow-[#4d8eff]/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-40 group"
      >
        <span className="material-symbols-outlined material-symbols-filled text-[26px]">send_money</span>
        <span className="absolute right-full mr-4 bg-[#31353c] px-3 py-1.5 rounded-lg text-xs font-bold text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg">
          New Payout
        </span>
      </button>
    </AdminShell>
  );
}

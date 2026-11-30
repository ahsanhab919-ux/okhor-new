import { FormEvent, useMemo, useState } from 'react';
import { ScreenId, TransitionType, WalletTransaction } from '../types';
import { downloadCsv } from '../utils/exportHelpers';
import { ScholarShell } from '../components/layout/ScholarShell';

interface WalletPayoutsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  availableBalance: number;
  transactions: WalletTransaction[];
  onSubmitWithdrawal: (amount: number, method: 'Bank Transfer' | 'PayPal') => void;
  onAddFunds: (amount: number) => void;
}

export function WalletPayoutsScreen({
  onNavigate,
  onNotify,
  availableBalance,
  transactions,
  onSubmitWithdrawal,
  onAddFunds,
}: WalletPayoutsScreenProps) {
  const [payoutMethod, setPayoutMethod] = useState<'Bank Transfer' | 'PayPal'>('Bank Transfer');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Earnings' | 'Payouts'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return transactions.filter((t) => {
      const matchesTab =
        historyFilter === 'All' ||
        (historyFilter === 'Earnings' && t.type === 'Earning') ||
        (historyFilter === 'Payouts' && t.type === 'Withdrawal');
      const matchesSearch =
        !q || t.id.toLowerCase().includes(q) || t.type.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [transactions, historyFilter, searchQuery]);

  const handleWithdrawSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(withdrawAmount);
    if (Number.isNaN(numeric) || numeric < 100) {
      onNotify('Minimum Payout $100.00', 'Please enter a withdrawal amount of at least $100.00.', 'warning');
      return;
    }
    if (numeric > availableBalance) {
      onNotify('Insufficient Balance', 'Withdrawal amount exceeds available balance.', 'error');
      return;
    }
    onSubmitWithdrawal(numeric, payoutMethod);
    setWithdrawAmount('');
  };

  const handleDownloadStatement = () => {
    downloadCsv(
      'scholar-wallet-statement.csv',
      ['Transaction ID', 'Date', 'Time', 'Type', 'Amount USD', 'Status'],
      filteredTransactions.map((t) => [t.id, t.date, t.time, t.type, t.amount.toFixed(2), t.status]),
    );
    onNotify('Statement Downloaded', 'Exported Scholar OS wallet ledger to CSV.');
  };

  return (
    <ScholarShell
      variant="wallet"
      activeScreen="wallet"
      onNavigate={onNavigate}
      onNotify={onNotify}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <main className="p-6 pb-24 md:pb-10 space-y-6 max-w-7xl mx-auto w-full">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[#adc6ff] text-xs font-bold tracking-[0.2em] uppercase">
              Financial Overview
            </span>
            <h2 className="text-3xl font-extrabold font-headline tracking-tight mt-1 text-white">
              Wallet &amp; Payouts
            </h2>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadStatement}
              className="px-4 py-2 bg-[#1c2026] rounded-lg text-sm font-semibold hover:bg-[#262a31] transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              <span>Statement</span>
            </button>
            <button
              type="button"
              onClick={() => onAddFunds(500)}
              className="px-4 py-2 technical-gradient text-[#001a42] rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-[#adc6ff]/10 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              <span>Add Funds</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#1c2026] rounded-xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <span className="material-symbols-outlined text-6xl">account_balance_wallet</span>
            </div>
            <p className="text-[#c2c6d6] text-sm font-medium">Available for Withdrawal</p>
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="text-3xl lg:text-4xl font-extrabold font-headline text-[#adc6ff] tabular-nums">
                ${availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-bold text-[#ffb786] flex items-center gap-0.5 tabular-nums">
                <span className="material-symbols-outlined text-xs">trending_up</span>
                12%
              </span>
            </div>
            <p className="mt-4 text-xs text-[#c2c6d6]">Instant payouts available for this balance.</p>
          </div>

          <div className="bg-[#1c2026] rounded-xl p-6 relative overflow-hidden border border-[#424754]/20">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <span className="material-symbols-outlined text-6xl">hourglass_empty</span>
            </div>
            <p className="text-[#c2c6d6] text-sm font-medium">Pending Clearance</p>
            <div className="mt-4">
              <span className="text-3xl lg:text-4xl font-extrabold font-headline text-[#dfe2eb] tabular-nums">
                $2,840.00
              </span>
            </div>
            <p className="mt-4 text-xs text-[#c2c6d6]">
              Releasing in approx. <span className="text-[#dfe2eb] font-bold">3 days</span>
            </p>
          </div>

          <div className="bg-[#1c2026] rounded-xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <span className="material-symbols-outlined text-6xl">insights</span>
            </div>
            <p className="text-[#c2c6d6] text-sm font-medium">Lifetime Earnings</p>
            <div className="mt-4">
              <span className="text-3xl lg:text-4xl font-extrabold font-headline text-[#dfe2eb] tabular-nums">
                $42,105.00
              </span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 flex-1 bg-[#262a31] rounded-full overflow-hidden">
                <div className="h-full technical-gradient w-3/4" />
              </div>
              <span className="text-[11px] font-bold text-[#c2c6d6] uppercase tracking-wider tabular-nums">
                Target: $50k
              </span>
            </div>
          </div>
        </div>

        {/* Withdrawal & Payout Method Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Request Payout Module */}
          <div className="lg:col-span-2 bg-[#1c2026] rounded-xl overflow-hidden">
            <div className="bg-[#262a31] px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-lg font-headline flex items-center gap-2">
                <span className="material-symbols-outlined text-[#adc6ff]">payments</span>
                Request Payout
              </h3>
              <span className="text-xs text-[#adc6ff] font-bold uppercase tracking-wider">
                Priority Transfer
              </span>
            </div>

            <div className="p-6">
              <form onSubmit={handleWithdrawSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider block">
                      Payout Method
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPayoutMethod('Bank Transfer')}
                        className={`flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all ${
                          payoutMethod === 'Bank Transfer'
                            ? 'bg-[#262a31] border-[#adc6ff] ring-2 ring-[#adc6ff]/20'
                            : 'bg-[#262a31] border-transparent hover:border-[#424754]/50'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined mb-1 ${
                            payoutMethod === 'Bank Transfer' ? 'text-[#adc6ff]' : 'text-[#c2c6d6]'
                          }`}
                        >
                          account_balance
                        </span>
                        <span className="text-sm font-semibold">Bank Transfer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayoutMethod('PayPal')}
                        className={`flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all ${
                          payoutMethod === 'PayPal'
                            ? 'bg-[#262a31] border-[#adc6ff] ring-2 ring-[#adc6ff]/20'
                            : 'bg-[#262a31] border-transparent hover:border-[#424754]/50'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined mb-1 ${
                            payoutMethod === 'PayPal' ? 'text-[#adc6ff]' : 'text-[#c2c6d6]'
                          }`}
                        >
                          account_balance_wallet
                        </span>
                        <span className="text-sm font-semibold">PayPal</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#c2c6d6] uppercase tracking-wider block">
                      Amount to Withdraw
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#adc6ff] font-bold">
                        $
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-[#262a31] border border-[#424754]/20 rounded-lg py-4 pl-8 pr-4 text-2xl font-extrabold font-mono tabular-nums focus:ring-2 focus:ring-[#adc6ff]/30 focus:border-[#adc6ff] outline-none transition-all text-white"
                      />
                    </div>
                    <div className="flex justify-between text-xs font-bold text-[#c2c6d6] mt-1 tabular-nums">
                      <span>Min: $100.00</span>
                      <button
                        type="button"
                        onClick={() => setWithdrawAmount(availableBalance.toFixed(2))}
                        className="text-[#adc6ff] hover:underline"
                      >
                        Withdraw Max
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-[#0a0e14] rounded-lg flex items-start gap-3">
                  <span className="material-symbols-outlined text-[#ffb786]">info</span>
                  <p className="text-xs text-[#c2c6d6] leading-relaxed">
                    Payouts requested before 2:00 PM EST are processed same-day. A processing fee of{' '}
                    <span className="text-[#dfe2eb] font-bold">$1.50</span> applies to express transfers.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 technical-gradient text-[#001a42] rounded-lg font-extrabold text-lg flex items-center justify-center gap-3 shadow-xl shadow-[#adc6ff]/20 hover:opacity-95 active:scale-[0.98] transition-all"
                >
                  <span>Submit Withdrawal Request</span>
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </form>
            </div>
          </div>

          {/* Payout Method Detail */}
          <div className="bg-[#1c2026] rounded-xl p-6 flex flex-col">
            <h3 className="font-bold text-lg font-headline mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#ffb786]">verified_user</span>
              Active Method
            </h3>
            <div className="flex-1 space-y-6">
              <div className="p-4 rounded-lg bg-[#262a31] border border-[#424754]/20">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 technical-gradient rounded-lg text-[#001a42]">
                    <span className="material-symbols-outlined">
                      {payoutMethod === 'Bank Transfer' ? 'account_balance' : 'account_balance_wallet'}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-[#adc6ff] uppercase">Primary</span>
                </div>
                <p className="text-sm font-bold text-white">
                  {payoutMethod === 'Bank Transfer' ? 'Chase Manhattan Bank' : 'PayPal Scholar Account'}
                </p>
                <p className="text-xs text-[#c2c6d6] mt-1 font-mono tabular-nums">
                  {payoutMethod === 'Bank Transfer' ? '**** **** **** 8241' : 'alex.thompson@scholar.org'}
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-[#c2c6d6]">Account Holder</span>
                  <span className="font-semibold text-white">Alex Thompson</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#c2c6d6]">Routing Number</span>
                  <span className="font-semibold font-mono text-white">***4567</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#c2c6d6]">Verification Status</span>
                  <span className="text-[#adc6ff] font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined material-symbols-filled text-[15px]">
                      check_circle
                    </span>
                    Verified
                  </span>
                </div>
              </div>
            </div>

            {/* Manage Methods -> Payments & Revenue (push per prompt.txt) */}
            <button
              type="button"
              onClick={() => onNavigate('payments', 'push')}
              className="mt-8 w-full py-2.5 border border-[#424754]/40 rounded-lg text-sm font-bold hover:bg-[#262a31] transition-colors"
            >
              Manage Methods
            </button>
          </div>
        </div>

        {/* Transaction History Table */}
        <div className="bg-[#1c2026] rounded-xl overflow-hidden">
          <div className="px-6 py-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <h3 className="font-bold text-lg font-headline">Transaction History</h3>
            <div className="flex gap-1 bg-[#181c22] p-1 rounded-lg">
              {(['All', 'Earnings', 'Payouts'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setHistoryFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    historyFilter === tab
                      ? 'bg-[#31353c] text-[#adc6ff]'
                      : 'text-[#c2c6d6] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#262a31] border-b border-[#424754]/20">
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Transaction ID
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Date
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Type
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest text-right">
                    Amount
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest text-center">
                    Status
                  </th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#c2c6d6] uppercase tracking-widest" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#424754]/15">
                {filteredTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-[#262a31]/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-xs font-mono font-bold tabular-nums">{txn.id}</span>
                    </td>
                    <td className="px-6 py-4 tabular-nums">
                      <p className="text-sm font-semibold">{txn.date}</p>
                      <p className="text-[11px] text-[#c2c6d6]">{txn.time}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-[#dfe2eb]">{txn.type}</span>
                    </td>
                    <td className="px-6 py-4 text-right font-mono tabular-nums">
                      <span
                        className={`text-sm font-extrabold ${
                          txn.amount > 0
                            ? 'text-[#adc6ff]'
                            : txn.type === 'Refund'
                              ? 'text-[#ffb4ab]'
                              : 'text-[#dfe2eb]'
                        }`}
                      >
                        {txn.amount > 0 ? '+' : '-'}${Math.abs(txn.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`text-xs font-bold ${
                          txn.status === 'Completed'
                            ? 'text-[#adc6ff]'
                            : txn.status === 'Under Review'
                              ? 'text-[#ffb786]'
                              : 'text-[#c2c6d6]'
                        }`}
                      >
                        {txn.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onNotify(
                            `Transaction ${txn.id}`,
                            `${txn.type} of $${Math.abs(txn.amount).toFixed(2)} · Status: ${txn.status}`,
                            'info',
                          )
                        }
                        className="text-[#c2c6d6] hover:text-[#adc6ff] p-1"
                        aria-label={`Inspect ${txn.id}`}
                      >
                        <span className="material-symbols-outlined text-sm">visibility</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 bg-[#262a31] flex justify-between items-center">
            <span className="text-xs text-[#c2c6d6] tabular-nums">
              Showing {filteredTransactions.length} of 128 transactions
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded bg-[#31353c] flex items-center justify-center hover:bg-[#adc6ff]/20 transition-colors"
                aria-label="Previous page"
              >
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`w-8 h-8 rounded flex items-center justify-center font-bold text-xs tabular-nums transition-colors ${
                    page === n
                      ? 'bg-[#adc6ff] text-[#001a42]'
                      : 'bg-[#31353c] hover:bg-[#adc6ff]/20 text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(3, p + 1))}
                className="w-8 h-8 rounded bg-[#31353c] flex items-center justify-center hover:bg-[#adc6ff]/20 transition-colors"
                aria-label="Next page"
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </ScholarShell>
  );
}

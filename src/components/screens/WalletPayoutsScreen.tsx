import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { downloadWalletStatement } from '../../utils/fileExports';
import { ScholarOsShell } from '../ScholarOsShell';

type TxFilter = 'ALL' | 'Earning' | 'Withdrawal';

export const WalletPayoutsScreen: React.FC = () => {
  const { user, walletSummary, walletTransactions, requestPayout, addWalletFunds, showToast } =
    useApp();

  const [payoutMethod, setPayoutMethod] = useState<'Bank Transfer' | 'PayPal'>('Bank Transfer');
  const [amountInput, setAmountInput] = useState<string>('1500.00');
  const [txFilter, setTxFilter] = useState<TxFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddFundsForm, setShowAddFundsForm] = useState<boolean>(false);
  const [depositAmount, setDepositAmount] = useState<string>('500');

  const lifetimeGoal = 50000;
  const lifetimeProgressPct = Math.min(100, (walletSummary.lifetimeEarnings / lifetimeGoal) * 100);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return walletTransactions.filter((tx) => {
      if (txFilter === 'Earning' && tx.type !== 'Earning') return false;
      if (txFilter === 'Withdrawal' && tx.type !== 'Withdrawal') return false;
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.type.toLowerCase().includes(q) ||
        tx.status.toLowerCase().includes(q) ||
        (tx.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [walletTransactions, txFilter, searchQuery]);

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amountInput);
    const ok = requestPayout(numeric, payoutMethod);
    if (ok) {
      setAmountInput('');
    }
  };

  const handleAddFundsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(depositAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      showToast('Enter a valid deposit amount.', 'warning');
      return;
    }
    addWalletFunds(numeric);
    setShowAddFundsForm(false);
  };

  return (
    <ScholarOsShell
      activeScreen="wallet"
      sidebarTitle="Scholar OS"
      sidebarSubtitle="Academic Excellence"
      sidebarIcon="school"
      topSearchPlaceholder="Search transactions..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
            Treasury &amp; Scholar Disbursements
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface mt-0.5">
            Wallet &amp; Payouts
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Withdraw royalties, review institutional clearance, and audit your settlement history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              downloadWalletStatement({
                user,
                walletSummary,
                transactions: walletTransactions,
                format: 'csv',
              });
              showToast('Downloaded transaction ledger as CSV.', 'success');
            }}
            className="px-3.5 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">table_view</span>
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              downloadWalletStatement({
                user,
                walletSummary,
                transactions: walletTransactions,
                format: 'html',
              });
              showToast('Downloaded printable royalty & payout statement.', 'success');
            }}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">receipt_long</span>
            <span>Statement</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddFundsForm((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">add_card</span>
            <span>Add Funds</span>
          </button>
        </div>
      </div>

      {/* Quick Grant Deposit Drawer */}
      {showAddFundsForm && (
        <form
          onSubmit={handleAddFundsSubmit}
          className="mb-6 p-4 sm:p-5 rounded-2xl bg-surface-container border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined">account_balance</span>
            </div>
            <div>
              <div className="text-sm font-bold text-on-surface">
                Add Institutional Grant Deposit
              </div>
              <div className="text-xs text-on-surface-variant">
                Instantly credit research stipends or grant balances to your Scholar OS wallet.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-32">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-on-surface-variant">
                $
              </span>
              <input
                type="number"
                min={10}
                step={10}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full pl-7 pr-3 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary text-on-primary-container text-xs font-bold"
            >
              Deposit
            </button>
            <button
              type="button"
              onClick={() => setShowAddFundsForm(false)}
              className="p-2 text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </form>
      )}

      {/* 3 Bento Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-primary/25">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Available for Withdrawal
            </span>
            <span className="material-symbols-outlined text-primary">account_balance_wallet</span>
          </div>
          <div className="font-headline text-3xl font-extrabold text-on-surface">
            $
            {walletSummary.availableBalance.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="text-xs text-emerald-400 font-semibold mt-2">
            Ready for instant bank or PayPal settlement
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Pending Clearance
            </span>
            <span className="material-symbols-outlined text-tertiary">hourglass_top</span>
          </div>
          <div className="font-headline text-3xl font-extrabold text-on-surface">
            $
            {walletSummary.pendingClearance.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="text-xs text-on-surface-variant mt-2">
            Clears within 2–3 business days
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Lifetime Earnings
            </span>
            <span className="text-[11px] font-bold text-primary">
              {lifetimeProgressPct.toFixed(0)}% of $50k goal
            </span>
          </div>
          <div className="font-headline text-3xl font-extrabold text-on-surface">
            $
            {walletSummary.lifetimeEarnings.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden mt-3">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-tertiary"
              style={{ width: `${lifetimeProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Withdrawal Form (2/3) & Active Method (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        <form
          onSubmit={handleWithdrawSubmit}
          className="xl:col-span-8 p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline font-bold text-base text-on-surface">Request Payout</h2>
              <p className="text-xs text-on-surface-variant">
                Minimum withdrawal $100.00 • Express clearing fee $1.50
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
              Zero FX Markup
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'Bank Transfer' as const,
                  title: 'Bank Transfer (ACH / Wire)',
                  subtitle: 'Chase Manhattan •••• 8241 • 1-2 days',
                  icon: 'account_balance',
                },
                {
                  id: 'PayPal' as const,
                  title: 'PayPal Scholar Payout',
                  subtitle: 'Instant settlement • scholar@okkhor.org',
                  icon: 'payments',
                },
              ] as const
            ).map((opt) => {
              const active = payoutMethod === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPayoutMethod(opt.id)}
                  className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 ${
                    active
                      ? 'bg-primary/10 border-primary/50'
                      : 'bg-surface-container-high/55 border-outline-variant/20 hover:border-outline-variant/40'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-xl ${
                      active ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {opt.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-on-surface">{opt.title}</div>
                    <div className="text-[11px] text-on-surface-variant mt-0.5">{opt.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-on-surface-variant">
                Withdrawal Amount (USD)
              </label>
              <button
                type="button"
                onClick={() => setAmountInput(walletSummary.availableBalance.toFixed(2))}
                className="text-xs font-bold text-primary hover:underline"
              >
                Withdraw Max (${walletSummary.availableBalance.toFixed(2)})
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-on-surface-variant">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Enter amount (min $100.00)"
                  className="w-full pl-8 pr-4 py-3 rounded-xl bg-surface-container-high border border-outline-variant/25 text-base font-headline font-bold text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/15 hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Submit Withdrawal Request
              </button>
            </div>
          </div>
        </form>

        {/* Active Method Card */}
        <section className="xl:col-span-4 p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Active Method
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                <span className="material-symbols-outlined text-xs">verified</span>
                Verified
              </span>
            </div>

            <div className="p-4 rounded-xl bg-gradient-to-br from-surface-container-high to-surface-container-lowest border border-outline-variant/25 mb-4">
              <div className="flex items-center justify-between mb-5">
                <span className="material-symbols-outlined text-2xl text-primary">
                  account_balance
                </span>
                <span className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">
                  Primary Settlement
                </span>
              </div>
              <div className="font-headline font-bold text-base text-on-surface">
                Chase Manhattan Bank
              </div>
              <div className="font-mono text-sm text-on-surface-variant mt-1 tracking-wider">
                **** **** **** 8241
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant mt-4 pt-3 border-t border-outline-variant/20">
                <span>SWIFT / ACH Enabled</span>
                <span className="text-primary font-bold">USD</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              showToast('Bank verification settings are locked under 2FA protection.', 'info')
            }
            className="w-full py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors"
          >
            Manage Methods
          </button>
        </section>
      </div>

      {/* Transaction History Table */}
      <section className="rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden">
        <div className="p-5 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold text-base text-on-surface">
              Transaction History
            </h2>
            <p className="text-xs text-on-surface-variant">
              Live settlement ledger synced with your wallet balance
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-surface-container-high border border-outline-variant/20 self-start sm:self-auto">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'Earning', label: 'Earnings' },
                { id: 'Withdrawal', label: 'Payouts' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTxFilter(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  txFilter === tab.id
                    ? 'bg-primary text-on-primary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container-lowest/30">
                <th className="py-3.5 pl-5 pr-3">Transaction ID</th>
                <th className="py-3.5 px-3">Date &amp; Time</th>
                <th className="py-3.5 px-3">Type</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-on-surface-variant text-xs">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const statusTone =
                    tx.status === 'Completed'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : tx.status === 'Pending'
                        ? 'bg-tertiary/15 text-tertiary'
                        : 'bg-error/15 text-error';
                  const positive = tx.amount >= 0;
                  return (
                    <tr key={tx.id} className="hover:bg-surface-container-high/45 transition-colors">
                      <td className="py-4 pl-5 pr-3">
                        <div className="font-mono text-xs font-bold text-on-surface">{tx.id}</div>
                        {tx.note && (
                          <div className="text-[11px] text-on-surface-variant mt-0.5">{tx.note}</div>
                        )}
                      </td>
                      <td className="py-4 px-3 text-xs text-on-surface-variant whitespace-nowrap">
                        <div className="text-on-surface font-medium">{tx.date}</div>
                        <div>{tx.time}</div>
                      </td>
                      <td className="py-4 px-3 text-xs font-semibold text-on-surface">{tx.type}</td>
                      <td className="py-4 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-bold ${statusTone}`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td
                        className={`py-4 pl-3 pr-5 text-right font-headline font-extrabold whitespace-nowrap ${
                          positive ? 'text-emerald-400' : 'text-on-surface'
                        }`}
                      >
                        {positive ? '+' : '-'}$
                        {Math.abs(tx.amount).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </ScholarOsShell>
  );
};

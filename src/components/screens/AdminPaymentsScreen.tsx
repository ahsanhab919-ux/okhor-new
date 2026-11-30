import React, { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { PlatformTransaction } from '../../types/adminRbac';
import { buildCsv, downloadFile } from '../../utils/fileExports';
import { AdminPanelShell } from '../AdminPanelShell';
import { ScholarAvatar } from '../ScholarAvatar';

const STATUS_FILTERS: ('ALL' | PlatformTransaction['securityStatus'])[] = [
  'ALL',
  'SECURE',
  'ENCRYPTED',
  'PROCESSING',
];

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

function unmaskedDisplayAccount(tx: PlatformTransaction): string {
  const digits = tx.id.replace(/\D/g, '').padStart(4, '7');
  return `ACCT-OKH-${digits.slice(0, 4)}-9920`;
}

export const AdminPaymentsScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const { session, governance, refreshGovernance, recordPiiAudit } = useAdminAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PlatformTransaction['securityStatus']>('ALL');
  const [piiRevealed, setPiiRevealed] = useState(false);
  const [selectedTx, setSelectedTx] = useState<PlatformTransaction | null>(null);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  const transactions = governance?.transactions ?? [];

  const filteredTx = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesStatus = statusFilter === 'ALL' || tx.securityStatus === statusFilter;
      const matchesQuery =
        !q ||
        tx.id.toLowerCase().includes(q) ||
        tx.recipient.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [transactions, statusFilter, searchQuery]);

  const handleTogglePii = async () => {
    const nextVal = !piiRevealed;
    setPiiRevealed(nextVal);
    await recordPiiAudit(nextVal);
    showToast(
      nextVal
        ? 'Dynamic PII masking temporarily lifted — logged in Security Audit Trail.'
        : 'Dynamic PII masking re-engaged for financial ledger.',
      nextVal ? 'warning' : 'success'
    );
  };

  const handleDownloadCsv = () => {
    const csv = buildCsv(
      ['Transaction ID', 'Recipient', 'Account Reference', 'Amount (USD)', 'Security Status', 'Date'],
      filteredTx.map((tx) => [
        tx.id,
        tx.recipient,
        piiRevealed ? unmaskedDisplayAccount(tx) : tx.maskedAccount,
        tx.amount.toFixed(2),
        tx.securityStatus,
        tx.dateLabel,
      ])
    );
    downloadFile('okkhor-platform-ledger.csv', csv, 'text/csv;charset=utf-8;');
    showToast('Exported filtered platform financial ledger CSV.', 'info');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-payments"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Payments & Ledger"
      sidebarIcon="payments"
      topSearchPlaceholder="Search transaction ID, scholar..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Revenue &amp; Compliance / Payments Ledger
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Platform Payments &amp; Payout Governance
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Audit platform subscription revenue, verified scholar disbursements, and commission splits with full PII logging.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base">download</span>
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('admin-analytics', { transition: 'none' })}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base">assessment</span>
            <span>Generate Report</span>
          </button>
        </div>
      </div>

      {/* 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant mb-2">
            <span>Total Platform Revenue</span>
            <span className="material-symbols-outlined text-lg text-primary">account_balance</span>
          </div>
          <p className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
            $1,284,592.00
          </p>
          <p className="text-xs font-semibold text-tertiary mt-1.5 tabular-nums">
            +14.8% vs prior 30-day settlement cycle
          </p>
        </div>

        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant mb-2">
            <span>Scholar Payouts Settled</span>
            <span className="material-symbols-outlined text-lg text-tertiary">paid</span>
          </div>
          <p className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
            $842,104.50
          </p>
          <p className="text-xs text-on-surface-variant mt-1.5 tabular-nums">
            65.6% creator revenue share distributed
          </p>
        </div>

        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant mb-2">
            <span>Okkhor Platform Commissions</span>
            <span className="material-symbols-outlined text-lg text-primary">savings</span>
          </div>
          <p className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface tabular-nums">
            $442,487.50
          </p>
          <p className="text-xs text-on-surface-variant mt-1.5 tabular-nums">
            Net operating treasury after gateway fees
          </p>
        </div>
      </div>

      {/* Main Layout: Transactions Table + Compliance Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-surface-container rounded-2xl border border-outline-variant/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-base font-bold text-on-surface">
                Disbursement &amp; Settlement Ledger
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                Showing {filteredTx.length} of {transactions.length} audited settlements
              </p>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === status
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-high/50 border-b border-outline-variant/20 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  <th className="py-3 px-5">Transaction</th>
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Destination</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Integrity</th>
                  <th className="py-3 px-5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-sm">
                {filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 px-5 text-center text-sm text-on-surface-variant">
                      No transactions match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredTx.map((tx) => (
                    <tr key={tx.id} className="hover:bg-surface-container-high/35 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-mono text-xs font-bold text-on-surface">{tx.id}</div>
                        <div className="text-[11px] text-on-surface-variant">{tx.dateLabel}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <ScholarAvatar name={tx.recipient} initials={tx.initials} size="sm" />
                          <span className="font-semibold text-on-surface text-xs sm:text-sm">
                            {tx.recipient}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant">
                        {piiRevealed ? unmaskedDisplayAccount(tx) : tx.maskedAccount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-on-surface tabular-nums">
                        {formatUsd(tx.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-bold ${
                            tx.securityStatus === 'SECURE'
                              ? 'text-tertiary'
                              : tx.securityStatus === 'ENCRYPTED'
                                ? 'text-primary'
                                : 'text-on-surface-variant'
                          }`}
                        >
                          {tx.securityStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          className="text-xs font-bold text-primary hover:underline whitespace-nowrap"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Compliance & Dynamic Data Masking Card */}
        <div className="xl:col-span-4 space-y-5">
          <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">verified_user</span>
              </div>
              <div>
                <h2 className="font-headline text-sm font-bold text-on-surface">
                  Dynamic Data Masking
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  PCI-DSS &amp; Financial PII Governance
                </p>
              </div>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed mb-4">
              Beneficiary routing references remain redacted by default. Revealing unmasked identifiers writes an immutable entry to the Okkhor Security Audit Log under your admin account.
            </p>

            <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-on-surface">Current Masking State</p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  {piiRevealed ? 'Unmasked (Audit Active)' : 'Redacted (Standard)'}
                </p>
              </div>
              <span
                className={`text-xs font-extrabold ${
                  piiRevealed ? 'text-error' : 'text-tertiary'
                }`}
              >
                {piiRevealed ? 'EXPOSED' : 'PROTECTED'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleTogglePii}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                piiRevealed
                  ? 'bg-error text-on-error hover:opacity-95'
                  : 'bg-surface-container-high border border-outline-variant/30 text-on-surface hover:border-primary'
              }`}
            >
              <span className="material-symbols-outlined text-base">
                {piiRevealed ? 'visibility_off' : 'visibility'}
              </span>
              <span>{piiRevealed ? 'Mask PII Identifiers' : 'Reveal PII (Audited)'}</span>
            </button>
          </div>

          <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5">
            <h3 className="font-headline text-sm font-bold text-on-surface mb-3">
              Settlement Integrity Checks
            </h3>
            <ul className="space-y-3 text-xs">
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">Escrow Reconciliation</span>
                <span className="font-bold text-tertiary">Matched (100%)</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">AML / Sanctions Screening</span>
                <span className="font-bold text-tertiary">0 Flags</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-on-surface-variant">Next Automated Payout Batch</span>
                <span className="font-bold text-on-surface tabular-nums">1st of Month · 00:00 UTC</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Receipt Detail Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Settlement Receipt Details"
        >
          <div className="w-full max-w-md bg-surface-container rounded-2xl border border-outline-variant/30 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Verified Settlement Receipt
                </p>
                <h3 className="font-headline text-lg font-extrabold text-on-surface mt-0.5 font-mono">
                  {selectedTx.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close receipt modal"
                className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs border-y border-outline-variant/20 py-4 my-4">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Beneficiary</span>
                <span className="font-bold text-on-surface">{selectedTx.recipient}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Destination Reference</span>
                <span className="font-mono font-semibold text-on-surface">
                  {piiRevealed ? unmaskedDisplayAccount(selectedTx) : selectedTx.maskedAccount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Settlement Amount</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {formatUsd(selectedTx.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Verification Status</span>
                <span className="font-bold text-tertiary">{selectedTx.securityStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Timestamp</span>
                <span className="font-semibold text-on-surface">{selectedTx.dateLabel}</span>
              </div>
              {selectedTx.complianceNote && (
                <div className="pt-2 border-t border-outline-variant/15">
                  <span className="text-on-surface-variant block mb-1">Compliance Note</span>
                  <p className="text-on-surface">{selectedTx.complianceNote}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const csv = buildCsv(
                    ['Transaction ID', 'Recipient', 'Account', 'Amount', 'Status', 'Date'],
                    [
                      [
                        selectedTx.id,
                        selectedTx.recipient,
                        piiRevealed ? unmaskedDisplayAccount(selectedTx) : selectedTx.maskedAccount,
                        selectedTx.amount.toFixed(2),
                        selectedTx.securityStatus,
                        selectedTx.dateLabel,
                      ],
                    ]
                  );
                  downloadFile(`${selectedTx.id}-receipt.csv`, csv, 'text/csv;charset=utf-8;');
                  showToast(`Downloaded receipt for ${selectedTx.id}.`, 'info');
                }}
                className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary"
              >
                Export Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminPanelShell>
  );
};

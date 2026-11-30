import { AuditLogEntry, WalletTransaction } from '../data/scholarOsData';
import { Episode, UserProfile, VideoBookmark } from '../types/okkhor';

function escapeCsvCell(value: string | number | null | undefined): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const payload =
    mimeType.toLowerCase().includes('text/csv') && !content.startsWith('\uFEFF')
      ? `\uFEFF${content}`
      : content;
  const blob = new Blob([payload], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildEpisodeBibtex(episode: Episode): string {
  const yearMatch = episode.date.match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : String(new Date().getFullYear());
  const citeKey = `okkhor_${slugify(episode.episodeCode)}_${year}`;
  const cleanTitle = episode.title.replace(/[{}]/g, '');
  const cleanAuthors = episode.authors.replace(/[{}]/g, '');
  const cleanSummary = episode.summary.replace(/[{}]/g, '');

  return `@article{${citeKey},
  author  = {${cleanAuthors}},
  title   = {{${cleanTitle}}},
  journal = {Okkhor Master Archive Library},
  year    = {${year}},
  volume  = {${episode.episodeCode}},
  note    = {Discipline: ${episode.discipline}; Duration: ${episode.duration}},
  abstract = {${cleanSummary}}
}\n`;
}

export function downloadEpisodeBibtex(episode: Episode): string {
  const bibtex = buildEpisodeBibtex(episode);
  const filename = `${slugify(episode.episodeCode)}-${slugify(episode.title)}.bib`;
  downloadFile(filename, bibtex, 'application/x-bibtex;charset=utf-8');
  return bibtex;
}

export function downloadEpisodeMonograph(episode: Episode): void {
  const sectionsHtml = episode.sections
    .map(
      (sec, idx) => `
      <section style="margin-top:24px;padding:18px 20px;border:1px solid #d5dbe6;border-radius:10px;background:#fafbfe;">
        <h2 style="margin:0 0 8px 0;font-size:17px;color:#111827;">${idx + 1}. ${escapeHtml(sec.heading)}</h2>
        <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;">${escapeHtml(sec.body)}</p>
        ${
          sec.banglaNote
            ? `<p style="margin:12px 0 0 0;padding-top:10px;border-top:1px solid #e2e8f0;font-size:14px;color:#9a3412;">${escapeHtml(sec.banglaNote)}</p>`
            : ''
        }
        ${
          sec.citation
            ? `<p style="margin:8px 0 0 0;font-size:11px;font-family:monospace;color:#64748b;">Citation: ${escapeHtml(sec.citation)}</p>`
            : ''
        }
      </section>`
    )
    .join('');

  const takeawaysHtml = episode.keyTakeaways
    .map((item) => `<li style="margin-bottom:6px;">${escapeHtml(item)}</li>`)
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(episode.episodeCode)} — ${escapeHtml(episode.title)} | Okkhor Archive</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 24px 60px; color: #0f172a; }
    @media print { body { margin: 16px auto; } }
  </style>
</head>
<body>
  <header style="border-bottom:2px solid #1d4ed8;padding-bottom:16px;margin-bottom:24px;">
    <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#1d4ed8;">
      Okkhor Master Archive Library • ${escapeHtml(episode.episodeCode)} • ${escapeHtml(episode.discipline)}
    </div>
    <h1 style="margin:8px 0 6px 0;font-size:28px;line-height:1.2;">${escapeHtml(episode.title)}</h1>
    <div style="font-size:13px;color:#475569;">
      <strong>Authors:</strong> ${escapeHtml(episode.authors)} &nbsp;|&nbsp;
      <strong>Published:</strong> ${escapeHtml(episode.date)} &nbsp;|&nbsp;
      <strong>Length:</strong> ${escapeHtml(episode.duration)}
    </div>
  </header>
  <section style="background:#f1f5f9;padding:16px 20px;border-radius:10px;">
    <h2 style="margin:0 0 8px 0;font-size:13px;text-transform:uppercase;letter-spacing:0.12em;color:#334155;">Executive Summary</h2>
    <p style="margin:0;font-size:14px;line-height:1.7;color:#1e293b;">${escapeHtml(episode.summary)}</p>
  </section>
  ${
    takeawaysHtml
      ? `<section style="margin-top:20px;">
          <h2 style="margin:0 0 8px 0;font-size:15px;color:#0f172a;">Key Scholarly Takeaways</h2>
          <ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.6;color:#334155;">${takeawaysHtml}</ul>
        </section>`
      : ''
  }
  ${sectionsHtml}
  <footer style="margin-top:36px;padding-top:14px;border-top:1px solid #cbd5e1;font-size:11px;color:#64748b;">
    Exported from Okkhor Digital Archive on ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}. Print or Save as PDF from your browser if needed.
  </footer>
</body>
</html>`;

  downloadFile(`${slugify(episode.episodeCode)}-monograph.html`, html, 'text/html;charset=utf-8');
}

export function downloadAnalyticsReportCsv(params: {
  rangeLabel: string;
  kpis: { label: string; value: string; delta: string }[];
  series: { label: string; viewsLabel: string; compLabel: string }[];
  cohorts: { cohort: string; users: string; w1: number; w2: number; w3: number; w4: number }[];
}): void {
  const rows: (string | number)[][] = [];
  rows.push(['SECTION', 'METRIC / PERIOD', 'PRIMARY VALUE', 'SECONDARY / DELTA', 'EXTRA']);
  for (const kpi of params.kpis) {
    rows.push(['KPI', kpi.label, kpi.value, kpi.delta, params.rangeLabel]);
  }
  for (const pt of params.series) {
    rows.push(['ENGAGEMENT', pt.label, pt.viewsLabel, pt.compLabel, 'Views / Completions']);
  }
  for (const c of params.cohorts) {
    rows.push([
      'RETENTION COHORT',
      c.cohort,
      `${c.users} scholars`,
      `W1:${c.w1}% W2:${c.w2}% W3:${c.w3}% W4:${c.w4}%`,
      '4-Week Retention',
    ]);
  }
  const csv = buildCsv(rows[0].map(String), rows.slice(1));
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadFile(
    `okkhor-analytics-${slugify(params.rangeLabel)}-${dateStamp}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
}

export function downloadAuditLogCsv(auditLogs: AuditLogEntry[]): void {
  const csv = buildCsv(
    ['ID', 'Timestamp', 'Title', 'Actor', 'Description', 'Highlight', 'Severity'],
    auditLogs.map((entry) => [
      entry.id,
      entry.timestamp,
      entry.title,
      entry.actor,
      entry.description,
      entry.highlight ?? '',
      entry.tone,
    ])
  );
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadFile(`okkhor-security-audit-log-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
}

export function downloadWalletStatement(params: {
  user: UserProfile;
  walletSummary: {
    availableBalance: number;
    pendingClearance: number;
    lifetimeEarnings: number;
  };
  transactions: WalletTransaction[];
  format?: 'html' | 'csv';
}): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  if (params.format === 'csv') {
    const csv = buildCsv(
      ['Transaction ID', 'Date', 'Time', 'Type', 'Status', 'Amount (USD)', 'Note'],
      params.transactions.map((tx) => [
        tx.id,
        tx.date,
        tx.time,
        tx.type,
        tx.status,
        tx.amount.toFixed(2),
        tx.note ?? '',
      ])
    );
    downloadFile(`okkhor-wallet-statement-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    return;
  }

  const rowsHtml = params.transactions
    .map(
      (tx) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:12px;">${escapeHtml(tx.id)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;">${escapeHtml(tx.date)} ${escapeHtml(tx.time)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;">${escapeHtml(tx.type)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;">${escapeHtml(tx.status)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;text-align:right;font-weight:700;color:${tx.amount >= 0 ? '#047857' : '#0f172a'};">${tx.amount >= 0 ? '+' : '-'}$${Math.abs(tx.amount).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Okkhor Scholar OS — Royalty & Payout Statement (${dateStamp})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 840px; margin: 36px auto; padding: 0 24px 56px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; background: #f1f5f9; border-bottom: 2px solid #cbd5e1; color: #475569; }
  </style>
</head>
<body>
  <header style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1d4ed8;padding-bottom:16px;">
    <div>
      <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#1d4ed8;">Okkhor Scholar OS Treasury</div>
      <h1 style="margin:6px 0 2px;font-size:24px;">Royalty &amp; Payout Statement</h1>
      <div style="font-size:13px;color:#475569;">${escapeHtml(params.user.name)} (${escapeHtml(params.user.email)}) • ${escapeHtml(params.user.institution)}</div>
    </div>
    <div style="text-align:right;font-size:12px;color:#475569;">
      <div><strong>Statement Date:</strong> ${dateStamp}</div>
      <div><strong>Currency:</strong> USD</div>
    </div>
  </header>
  <section style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:20px;">
    <div style="padding:14px;border:1px solid #cbd5e1;border-radius:10px;">
      <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;">Available Balance</div>
      <div style="font-size:22px;font-weight:800;margin-top:4px;">$${params.walletSummary.availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    </div>
    <div style="padding:14px;border:1px solid #cbd5e1;border-radius:10px;">
      <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;">Pending Clearance</div>
      <div style="font-size:22px;font-weight:800;margin-top:4px;">$${params.walletSummary.pendingClearance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    </div>
    <div style="padding:14px;border:1px solid #cbd5e1;border-radius:10px;">
      <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;">Lifetime Earnings</div>
      <div style="font-size:22px;font-weight:800;margin-top:4px;">$${params.walletSummary.lifetimeEarnings.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
    </div>
  </section>
  <table>
    <thead>
      <tr>
        <th>Transaction ID</th>
        <th>Date &amp; Time</th>
        <th>Type</th>
        <th>Status</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

  downloadFile(`okkhor-royalty-statement-${dateStamp}.html`, html, 'text/html;charset=utf-8');
}

export function downloadBookmarksMarkdown(bookmarks: VideoBookmark[], episodes: Episode[]): void {
  const episodeMap = new Map(episodes.map((ep) => [ep.id, ep]));
  const lines: string[] = [
    '# Okkhor Timestamped Lecture Notes',
    '',
    `Exported on ${new Date().toLocaleString()}`,
    '',
  ];

  for (const bm of bookmarks) {
    const ep = episodeMap.get(bm.episodeId);
    lines.push(
      `- **[${formatTimestamp(bm.timestampSeconds)}]** ${ep ? `${ep.episodeCode}: ${ep.title}` : bm.episodeId} — *${bm.chapterTitle}*`
    );
    lines.push(`  - ${bm.note}`);
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadFile(`okkhor-lecture-notes-${dateStamp}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
}

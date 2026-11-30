import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { BatchIngestionFile } from '../../types/adminRbac';
import { buildCsv, downloadFile } from '../../utils/fileExports';
import { AdminPanelShell } from '../AdminPanelShell';

const TARGET_FIELD_OPTIONS = [
  'lecture_url',
  'resource_link',
  'syllabus_doc',
  'attachment_1',
  'cover_image',
  'preview_url',
];

function inferTypeFromName(fileName: string): BatchIngestionFile['type'] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.mov') || lower.endsWith('.webm')) return 'Video';
  if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.webp')) {
    return 'Image';
  }
  if (lower.endsWith('.csv') || lower.endsWith('.json') || lower.endsWith('.parquet')) return 'Dataset';
  return 'Document';
}

function defaultFieldForType(type: BatchIngestionFile['type']): string {
  switch (type) {
    case 'Video':
      return 'lecture_url';
    case 'Image':
      return 'cover_image';
    case 'Dataset':
      return 'resource_link';
    default:
      return 'syllabus_doc';
  }
}

export const AdminBulkUploadScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const { session, governance, refreshGovernance, publishBulkBatch } = useAdminAuth();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [batchFiles, setBatchFiles] = useState<BatchIngestionFile[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  useEffect(() => {
    if (!initialized && governance?.batchFiles) {
      setBatchFiles(governance.batchFiles);
      setInitialized(true);
    }
  }, [governance, initialized]);

  const ingestionMetrics = useMemo(() => {
    const total = batchFiles.length;
    const readyCount = batchFiles.filter((f) => f.status === 'Ready').length;
    const mappedCount = batchFiles.filter((f) => Boolean(f.targetField)).length;
    const batchPct = total === 0 ? 0 : Math.round((readyCount / total) * 100);
    const aiTagPct = total === 0 ? 0 : Math.round((mappedCount / total) * 100);
    return { total, readyCount, mappedCount, batchPct, aiTagPct };
  }, [batchFiles]);

  const visibleFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return batchFiles;
    return batchFiles.filter(
      (f) =>
        f.fileName.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q) ||
        f.targetField.toLowerCase().includes(q) ||
        f.aiTags.some((t) => t.toLowerCase().includes(q))
    );
  }, [batchFiles, searchQuery]);

  const appendFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming: BatchIngestionFile[] = Array.from(fileList).map((file, idx) => {
      const type = inferTypeFromName(file.name);
      return {
        id: `batch-local-${Date.now()}-${idx}`,
        fileName: file.name,
        type,
        targetField: defaultFieldForType(type),
        aiTags: ['Auto-Tagged', type],
        status: 'Ready',
      };
    });
    setBatchFiles((prev) => [...incoming, ...prev]);
    showToast(`Added ${incoming.length} file${incoming.length > 1 ? 's' : ''} to ingestion queue.`, 'success');
  };

  const handleFieldChange = (id: string, targetField: string) => {
    setBatchFiles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, targetField, status: 'Ready' } : item))
    );
  };

  const handleRemoveFile = (id: string) => {
    setBatchFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAutoMap = () => {
    setBatchFiles((prev) =>
      prev.map((item) => ({
        ...item,
        targetField: defaultFieldForType(item.type),
        status: 'Ready',
      }))
    );
    showToast('Auto-mapped all batch files to recommended catalog schema fields.', 'success');
  };

  const handleExportTemplate = () => {
    const csv = buildCsv(
      ['file_name', 'asset_type', 'target_field', 'ai_tags', 'status'],
      batchFiles.map((f) => [f.fileName, f.type, f.targetField, f.aiTags.join('; '), f.status])
    );
    downloadFile('okkhor-bulk-ingestion-map.csv', csv, 'text/csv;charset=utf-8;');
    showToast('Exported batch metadata map CSV template.', 'info');
  };

  const handleDiscardBatch = () => {
    setBatchFiles([]);
    showToast('Cleared active batch ingestion queue.', 'info');
  };

  const handlePublishBatch = async () => {
    if (batchFiles.length === 0) {
      showToast('Add at least one file before publishing a batch.', 'warning');
      return;
    }
    setPublishing(true);
    const res = await publishBulkBatch(
      batchFiles.map((f) => ({
        fileName: f.fileName,
        type: f.type,
        targetField: f.targetField,
      }))
    );
    setPublishing(false);
    if (!res.ok) {
      showToast(res.error || 'Could not publish bulk ingestion batch.', 'warning');
      return;
    }
    showToast(`Published ${batchFiles.length} ingested assets to Content Governance.`, 'success');
    navigate('admin-content', { transition: 'none' });
  };

  return (
    <AdminPanelShell
      activeScreen="admin-bulk-upload"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="Bulk Ingestion"
      sidebarIcon="cloud_upload"
      topSearchPlaceholder="Filter queued assets, target fields..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Platform Governance / Bulk Ingestion
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Bulk Asset Ingestion &amp; Schema Mapping
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Ingest lecture reels, archival manuscripts, and datasets directly into the governed Okkhor catalog.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportTemplate}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base">download</span>
            <span>Export Map Template</span>
          </button>
          <button
            type="button"
            onClick={handleAutoMap}
            disabled={batchFiles.length === 0}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary disabled:opacity-40 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-base text-primary">auto_fix_high</span>
            <span>Auto-Map Fields</span>
          </button>
        </div>
      </div>

      {/* Top Row: Dropzone + Active Ingestion Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            appendFiles(e.dataTransfer.files);
          }}
          className={`lg:col-span-7 rounded-2xl border-2 border-dashed p-6 sm:p-8 flex flex-col items-center justify-center text-center transition-colors ${
            dragActive
              ? 'border-primary bg-primary/5'
              : 'border-outline-variant/35 bg-surface-container hover:border-primary/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              appendFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-2xl">cloud_upload</span>
          </div>
          <h2 className="font-headline text-base font-bold text-on-surface">
            Drop Institutional Media or Metadata Packages
          </h2>
          <p className="text-xs text-on-surface-variant mt-1 max-w-md">
            Supports MP4/WebM lectures, PDF syllabi, CSV/JSON datasets, and high-res archival covers. Files are staged for RBAC review before catalog publication.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              Select Files from Device
            </button>
            <button
              type="button"
              onClick={() => {
                const sample: BatchIngestionFile = {
                  id: `batch-sample-${Date.now()}`,
                  fileName: `Bengal_Epigraphy_Packet_${batchFiles.length + 1}.pdf`,
                  type: 'Document',
                  targetField: 'syllabus_doc',
                  aiTags: ['Epigraphy', 'Archival'],
                  status: 'Ready',
                };
                setBatchFiles((prev) => [sample, ...prev]);
                showToast('Added sample archival manuscript packet to batch.', 'info');
              }}
              className="px-4 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary transition-colors whitespace-nowrap shrink-0"
            >
              Add Sample Manuscript
            </button>
          </div>
        </div>

        {/* Active Progress Panel */}
        <div className="lg:col-span-5 bg-surface-container rounded-2xl border border-outline-variant/20 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-headline text-sm font-bold text-on-surface uppercase tracking-wider">
                Active Ingestion Telemetry
              </h2>
              <span className="text-xs font-bold text-primary tabular-nums">
                {ingestionMetrics.total} Queued
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-on-surface">Batch Validation Progress</span>
                  <span className="font-bold text-on-surface tabular-nums">
                    {ingestionMetrics.batchPct}% ({ingestionMetrics.readyCount}/{ingestionMetrics.total})
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-container-lowest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${ingestionMetrics.batchPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-on-surface">AI Metadata &amp; Schema Tagging</span>
                  <span className="font-bold text-tertiary tabular-nums">
                    {ingestionMetrics.aiTagPct}% Mapped
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-container-lowest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-tertiary transition-all duration-300"
                    style={{ width: `${ingestionMetrics.aiTagPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-outline-variant/20 flex items-center justify-between gap-3">
            <div className="text-xs text-on-surface-variant">
              Publishes directly into <span className="font-semibold text-on-surface">Pending Review</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('admin-content', { transition: 'none' })}
              className="text-xs font-bold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              Open Content Queue
            </button>
          </div>
        </div>
      </div>

      {/* Metadata Mapping Table */}
      <div className="bg-surface-container rounded-2xl border border-outline-variant/20 overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-base font-bold text-on-surface">
              Schema Field Mapping Queue
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Assign every staged asset to its target catalog column before committing the batch.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardBatch}
              disabled={batchFiles.length === 0 || publishing}
              className="px-3.5 py-2 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface-variant hover:text-error hover:border-error/40 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              Discard Batch
            </button>
            <button
              type="button"
              onClick={handlePublishBatch}
              disabled={batchFiles.length === 0 || publishing}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 disabled:opacity-40 transition-opacity flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-base">publish</span>
              <span>{publishing ? 'Publishing...' : 'Review & Publish'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/50 border-b border-outline-variant/20 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-5">File Name</th>
                <th className="py-3 px-4">Asset Type</th>
                <th className="py-3 px-4">Target Schema Field</th>
                <th className="py-3 px-4">AI Classification</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm">
              {visibleFiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-sm text-on-surface-variant">
                    No files in the active ingestion queue. Drop files above or add a sample packet.
                  </td>
                </tr>
              ) : (
                visibleFiles.map((file) => (
                  <tr key={file.id} className="hover:bg-surface-container-high/35 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-on-surface max-w-[260px] truncate">
                      {file.fileName}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-on-surface-variant">
                      {file.type}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={file.targetField}
                        onChange={(e) => handleFieldChange(file.id, e.target.value)}
                        aria-label={`Target field for ${file.fileName}`}
                        className="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                      >
                        {TARGET_FIELD_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                      {file.aiTags.join(' · ')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center text-xs font-bold ${
                          file.status === 'Ready' ? 'text-tertiary' : 'text-primary'
                        }`}
                      >
                        {file.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.id)}
                        className="text-xs font-bold text-on-surface-variant hover:text-error transition-colors"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminPanelShell>
  );
};

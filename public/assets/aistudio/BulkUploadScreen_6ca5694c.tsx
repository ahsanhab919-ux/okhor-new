import { ChangeEvent, DragEvent, useMemo, useRef, useState } from 'react';
import { BatchFileItem, ScreenId, TransitionType } from '../types';
import { downloadCsv } from '../utils/exportHelpers';
import { AdminShell } from '../components/layout/AdminShell';

interface BulkUploadScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  batchFiles: BatchFileItem[];
  onAddBatchFiles: (files: BatchFileItem[]) => void;
  onUpdateBatchField: (id: string, field: string) => void;
  onAutoMapBatch: () => void;
  onDiscardBatch: () => void;
  onPublishBatch: () => void;
}

export function BulkUploadScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  batchFiles,
  onAddBatchFiles,
  onUpdateBatchField,
  onAutoMapBatch,
  onDiscardBatch,
  onPublishBatch,
}: BulkUploadScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const stats = useMemo(() => {
    const readyCount = batchFiles.filter((f) => f.status === 'Ready').length;
    const total = batchFiles.length;
    const batchPct = total === 0 ? 0 : Math.min(100, Math.round((readyCount / total) * 85 + 15));
    const tagPct = total === 0 ? 0 : Math.min(100, Math.round((readyCount / total) * 65 + 10));
    return {
      totalSelected: 153 + total,
      validated: 140 + readyCount,
      batchPct,
      tagPct,
    };
  }, [batchFiles]);

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const newItems: BatchFileItem[] = Array.from(fileList).map((file, idx) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const type: BatchFileItem['type'] =
        ext === 'mp4' || ext === 'mov' || ext === 'webm'
          ? 'Video'
          : ext === 'jpg' || ext === 'png' || ext === 'webp'
            ? 'Image'
            : ext === 'csv'
              ? 'Dataset'
              : 'Document';
      return {
        id: `bf-${Date.now()}-${idx}`,
        fileName: file.name,
        type,
        targetField: type === 'Video' ? 'lecture_url' : type === 'Image' ? 'cover_image' : 'syllabus_doc',
        aiTags: [type === 'Video' ? '#Lecture' : '#Curriculum', '#Ingested'],
        status: 'Ready',
      };
    });
    onAddBatchFiles(newItems);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFilesSelected(e.target.files);
    e.target.value = '';
  };

  const handleExportTemplate = () => {
    downloadCsv(
      'okkhor-ingestion-map-template.csv',
      ['file_name', 'type', 'target_field', 'ai_tags', 'status'],
      batchFiles.map((f) => [f.fileName, f.type, f.targetField, f.aiTags.join(' '), f.status]),
    );
    onNotify('Map Template Exported', 'Downloaded ingestion schema CSV template.');
  };

  return (
    <AdminShell
      activeScreen="bulk-upload"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      hideTopBar
      showNewPipelineButton={false}
    >
      <div className="p-6 lg:p-8 pb-32 max-w-[1440px] mx-auto">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-extrabold font-headline tracking-tight text-white">
              Bulk Upload &amp; Ingestion
            </h2>
            <p className="text-[#c2c6d6] mt-1 text-sm">
              Upload multiple resources and map metadata via AI orchestration.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="bg-[#262a31] px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-[#353940] transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">language</span>
              <span>{language === 'en' ? 'English' : 'বাংলা'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNotify('Ingestion Queue', '12 parallel streams optimizing incoming assets.', 'info')}
              className="relative bg-[#262a31] p-2 rounded-lg hover:bg-[#353940] transition-colors"
              aria-label="Queue Notifications"
            >
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#adc6ff] rounded-full" />
            </button>
            <div className="w-10 h-10 rounded-full bg-[#4d8eff] flex items-center justify-center border-2 border-[#1c2026]">
              <span className="font-bold text-[#00285d] text-xs">AD</span>
            </div>
          </div>
        </header>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* Drag & Drop Area */}
          <section className="col-span-12 lg:col-span-8 bg-[#1c2026] rounded-xl p-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleInputChange}
            />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`h-64 flex flex-col items-center justify-center text-center space-y-4 rounded-xl border-2 border-dashed transition-all cursor-pointer ${
                isDragging
                  ? 'border-[#adc6ff] bg-[#4d8eff]/10'
                  : 'border-[#424754]/50 bg-[#181c22] hover:border-[#adc6ff]/60'
              }`}
            >
              <div className="w-16 h-16 rounded-full bg-[#adc6ff]/10 flex items-center justify-center text-[#adc6ff]">
                <span className="material-symbols-outlined text-4xl">cloud_upload</span>
              </div>
              <div>
                <p className="text-xl font-bold text-white">Drag &amp; Drop files here</p>
                <p className="text-[#c2c6d6] text-sm mt-1">
                  Support for .mp4, .pdf, .zip, and .csv (max 2GB per file)
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="px-6 py-2.5 bg-[#4d8eff] text-[#00285d] font-bold rounded-lg hover:brightness-110 active:scale-95 transition-all"
              >
                Browse Files
              </button>
            </div>
          </section>

          {/* Progress Summary */}
          <section className="col-span-12 lg:col-span-4 bg-[#1c2026] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold font-headline text-white mb-5 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#adc6ff]">data_usage</span>
                Active Progress
              </h3>
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-[#c2c6d6]">
                    <span>Batch ingestion</span>
                    <span className="text-[#adc6ff] font-mono tabular-nums">{stats.batchPct}%</span>
                  </div>
                  <div className="h-2 w-full bg-[#31353c] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#4d8eff] to-[#adc6ff] rounded-full transition-all duration-300"
                      style={{ width: `${stats.batchPct}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-[#c2c6d6]">
                    <span>AI Tagging</span>
                    <span className="text-[#ffb786] font-mono tabular-nums">{stats.tagPct}%</span>
                  </div>
                  <div className="h-2 w-full bg-[#31353c] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#ffb786] rounded-full transition-all duration-300"
                      style={{ width: `${stats.tagPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 p-4 bg-[#181c22] rounded-lg flex items-center gap-3">
              <span className="material-symbols-outlined text-[#bdc7d9]">info</span>
              <p className="text-xs text-[#c2c6d6] leading-relaxed">
                System is optimizing 12 parallel streams for high-speed ingestion.
              </p>
            </div>
          </section>

          {/* Metadata Mapping Table */}
          <section className="col-span-12 bg-[#1c2026] rounded-xl overflow-hidden border border-[#424754]/15">
            <div className="px-6 py-4 border-b border-[#424754]/20 flex flex-wrap justify-between items-center gap-4">
              <h3 className="text-lg font-bold font-headline text-white">Metadata Mapping</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onAutoMapBatch}
                  className="bg-[#31353c] text-xs px-3.5 py-2 rounded-lg font-bold text-[#c2c6d6] hover:text-white transition-colors"
                >
                  Auto-Map Fields
                </button>
                <button
                  type="button"
                  onClick={handleExportTemplate}
                  className="bg-[#31353c] text-xs px-3.5 py-2 rounded-lg font-bold text-[#c2c6d6] hover:text-white transition-colors"
                >
                  Export Map Template
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#181c22]">
                    <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                      File Name
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                      Type
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                      Target Field (CSV/Excel)
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                      Suggested Tags
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#424754]/15">
                  {batchFiles.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-sm text-[#c2c6d6]">
                        Batch cleared. Drop or browse files above to begin a new pipeline.
                      </td>
                    </tr>
                  ) : (
                    batchFiles.map((file) => (
                      <tr key={file.id} className="hover:bg-[#262a31]/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              className={`material-symbols-outlined ${
                                file.type === 'Video'
                                  ? 'text-[#adc6ff]'
                                  : file.type === 'Document'
                                    ? 'text-[#ff8c8c]'
                                    : 'text-[#bdc7d9]'
                              }`}
                            >
                              {file.type === 'Video'
                                ? 'movie'
                                : file.type === 'Document'
                                  ? 'picture_as_pdf'
                                  : 'image'}
                            </span>
                            <span className="text-sm font-medium text-white">{file.fileName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-bold text-[#c2c6d6]">{file.type}</span>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={file.targetField}
                            onChange={(e) => onUpdateBatchField(file.id, e.target.value)}
                            aria-label={`Target field for ${file.fileName}`}
                            className="bg-[#262a31] border-none text-xs rounded-md text-white focus:ring-1 focus:ring-[#adc6ff] w-48 py-2 px-3 outline-none"
                          >
                            <option value="lecture_url">lecture_url</option>
                            <option value="resource_link">resource_link</option>
                            <option value="syllabus_doc">syllabus_doc</option>
                            <option value="attachment_1">attachment_1</option>
                            <option value="cover_image">cover_image</option>
                            <option value="preview_url">preview_url</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-[#ffb786] font-medium">
                            {file.aiTags.join(' · ')}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div
                            className={`flex items-center gap-2 text-xs font-bold uppercase ${
                              file.status === 'Ready' ? 'text-[#adc6ff]' : 'text-[#c2c6d6]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              {file.status === 'Ready' ? 'check_circle' : 'hourglass_top'}
                            </span>
                            <span>{file.status}</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {/* Fixed Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 lg:left-64 right-0 h-20 bg-[#181c22]/95 backdrop-blur-md border-t border-[#424754]/25 flex items-center justify-between px-6 lg:px-10 z-30 shadow-[0_-10px_30px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-[#c2c6d6] uppercase tracking-widest">
              Total Batch Items
            </span>
            <span className="text-base lg:text-lg font-bold text-white leading-tight tabular-nums">
              {stats.totalSelected} Files Selected
            </span>
          </div>
          <div className="h-8 w-px bg-[#424754]/30 hidden sm:block" />
          <div className="hidden sm:flex flex-col">
            <span className="text-[10px] font-bold text-[#c2c6d6] uppercase tracking-widest">
              Validation Status
            </span>
            <span className="text-base lg:text-lg font-bold text-[#adc6ff] leading-tight flex items-center gap-2 tabular-nums">
              <span className="material-symbols-outlined text-sm">verified</span>
              {stats.validated} Validated
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onDiscardBatch}
            className="px-5 py-2.5 text-sm font-bold text-[#dfe2eb] hover:text-white transition-colors whitespace-nowrap"
          >
            Discard Batch
          </button>
          <button
            type="button"
            onClick={onPublishBatch}
            className="px-6 lg:px-8 py-3 technical-gradient text-[#00285d] font-extrabold rounded-lg shadow-lg shadow-[#adc6ff]/20 hover:brightness-105 active:scale-95 transition-all whitespace-nowrap"
          >
            Review and Publish
          </button>
        </div>
      </footer>
    </AdminShell>
  );
}

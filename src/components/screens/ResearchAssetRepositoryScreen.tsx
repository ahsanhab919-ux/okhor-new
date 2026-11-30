import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { VaultAsset, VaultPermissionLevel } from '../../data/scholarOsData';
import { ScholarOsShell } from '../ScholarOsShell';

const KIND_ICON_MAP: Record<VaultAsset['kind'], { icon: string; toneClass: string }> = {
  folder: { icon: 'folder', toneClass: 'bg-primary/15 text-primary' },
  dataset: { icon: 'table_chart', toneClass: 'bg-tertiary/15 text-tertiary' },
  archive: { icon: 'folder_zip', toneClass: 'bg-indigo-500/15 text-indigo-400' },
  audio: { icon: 'graphic_eq', toneClass: 'bg-emerald-500/15 text-emerald-400' },
  paper: { icon: 'description', toneClass: 'bg-primary/15 text-primary' },
};

const PERMISSION_STYLES: Record<VaultPermissionLevel, string> = {
  Public: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Subscriber: 'bg-primary/15 text-primary border-primary/30',
  Private: 'bg-error/15 text-error border-error/30',
};

export const ResearchAssetRepositoryScreen: React.FC = () => {
  const {
    vaultAssets,
    addVaultAsset,
    updateVaultAssetPermission,
    deleteVaultAssets,
    auditLogs,
    permissionGuards,
    togglePermissionGuard,
    navigate,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [permissionFilter, setPermissionFilter] = useState<'ALL' | VaultPermissionLevel>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Quick upload modal form state
  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetKind, setNewAssetKind] = useState<VaultAsset['kind']>('dataset');
  const [newAssetPermission, setNewAssetPermission] = useState<VaultPermissionLevel>('Subscriber');
  const [newAssetTags, setNewAssetTags] = useState('Research, 2024');

  // API Token state
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vaultAssets.filter((asset) => {
      if (permissionFilter !== 'ALL' && asset.permission !== permissionFilter) return false;
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.metaLabel.toLowerCase().includes(q) ||
        asset.tags.some((t) => t.toLowerCase().includes(q)) ||
        asset.lastModified.toLowerCase().includes(q)
      );
    });
  }, [vaultAssets, searchQuery, permissionFilter]);

  const allFilteredSelected =
    filteredAssets.length > 0 && filteredAssets.every((a) => selectedIds.includes(a.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAssets.map((a) => a.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      showToast('Select one or more vault assets to run bulk actions.', 'info');
      return;
    }
    deleteVaultAssets(selectedIds);
    setSelectedIds([]);
  };

  const handleBulkPermission = (perm: VaultPermissionLevel) => {
    if (selectedIds.length === 0) return;
    selectedIds.forEach((id) => updateVaultAssetPermission(id, perm));
    setSelectedIds([]);
  };

  const handleQuickUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAssetName.trim();
    if (!trimmed) {
      showToast('Enter an asset filename or folder name.', 'warning');
      return;
    }
    const parsedTags = newAssetTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    addVaultAsset({
      name: trimmed,
      sizeLabel: newAssetKind === 'archive' ? '1.8 GB' : newAssetKind === 'audio' ? '84 MB' : '28 MB',
      metaLabel:
        newAssetKind === 'folder'
          ? '24 items'
          : newAssetKind === 'dataset'
            ? 'Dataset'
            : newAssetKind === 'archive'
              ? 'Archive'
              : newAssetKind === 'audio'
                ? 'Audio'
                : 'Paper',
      kind: newAssetKind,
      permission: newAssetPermission,
      tags: parsedTags.length > 0 ? parsedTags : ['Vault'],
    });
    setNewAssetName('');
    setShowUploadModal(false);
  };

  const handleGenerateToken = () => {
    const token = `okk_live_${Math.random().toString(36).slice(2, 10)}${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    setGeneratedToken(token);
    showToast('Scoped Scholar Vault API token generated.', 'success');
  };

  const handleCopyToken = () => {
    if (!generatedToken) return;
    navigator.clipboard?.writeText(generatedToken).catch(() => {});
    showToast('API Auth Token copied to clipboard.', 'success');
  };

  return (
    <ScholarOsShell
      activeScreen="repository"
      sidebarTitle="Okkhor Scholar"
      sidebarSubtitle="Enterprise Creator"
      sidebarIcon="database"
      topSearchPlaceholder="Search vault assets..."
      topSearchValue={searchQuery}
      onTopSearchChange={setSearchQuery}
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-primary/15 text-primary text-[11px] font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-sm">verified_user</span>
              Encrypted Vault
            </span>
            <span className="text-xs text-on-surface-variant font-medium">
              {vaultAssets.length} active repositories
            </span>
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Repository Management
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Manage raw datasets, Bengali manuscripts, media archives, and immutable access logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              value={permissionFilter}
              onChange={(e) => setPermissionFilter(e.target.value as 'ALL' | VaultPermissionLevel)}
              aria-label="Filter by permission"
              className="appearance-none bg-surface-container-high border border-outline-variant/25 text-on-surface text-xs font-semibold rounded-xl pl-3.5 pr-8 py-2.5 focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="ALL">All Access Tiers</option>
              <option value="Public">Public Only</option>
              <option value="Subscriber">Subscriber Only</option>
              <option value="Private">Private Only</option>
            </select>
            <span className="material-symbols-outlined text-base text-on-surface-variant absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              filter_list
            </span>
          </div>

          <button
            type="button"
            onClick={handleBulkDelete}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
              selectedIds.length > 0
                ? 'bg-error/15 text-error border-error/30 hover:bg-error/25'
                : 'bg-surface-container-high text-on-surface-variant border-outline-variant/25 hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-base">delete_sweep</span>
            <span>
              {selectedIds.length > 0 ? `Remove (${selectedIds.length})` : 'Bulk Action'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowUploadModal((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary-container to-primary text-on-primary-container text-xs font-bold shadow-md shadow-primary/20 hover:opacity-95 transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">cloud_upload</span>
            <span>Secure Upload</span>
          </button>
        </div>
      </div>

      {/* Inline Quick Secure Upload Drawer */}
      {showUploadModal && (
        <form
          onSubmit={handleQuickUpload}
          className="mb-6 p-5 rounded-2xl bg-surface-container border border-primary/30 shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">lock</span>
              <h2 className="font-headline font-bold text-sm text-on-surface">
                Quick Vault Upload — RAW_DATASETS_2024
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className="text-on-surface-variant hover:text-on-surface p-1"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={newAssetName}
              onChange={(e) => setNewAssetName(e.target.value)}
              placeholder="e.g., Sylheti_Phoneme_Corpus_24.csv"
              className="md:col-span-2 bg-surface-container-high border border-outline-variant/25 rounded-xl px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
            <select
              value={newAssetKind}
              onChange={(e) => setNewAssetKind(e.target.value as VaultAsset['kind'])}
              className="bg-surface-container-high border border-outline-variant/25 rounded-xl px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="dataset">Dataset (CSV / JSON)</option>
              <option value="folder">Manuscript Folder</option>
              <option value="archive">Media Archive (ZIP)</option>
              <option value="audio">Oral History Audio</option>
              <option value="paper">Research Paper (PDF)</option>
            </select>
            <select
              value={newAssetPermission}
              onChange={(e) => setNewAssetPermission(e.target.value as VaultPermissionLevel)}
              className="bg-surface-container-high border border-outline-variant/25 rounded-xl px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="Subscriber">Subscriber Only</option>
              <option value="Public">Public Access</option>
              <option value="Private">Private Vault</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3">
            <input
              type="text"
              value={newAssetTags}
              onChange={(e) => setNewAssetTags(e.target.value)}
              placeholder="Comma-separated tags (e.g., Linguistics, V-Scan)"
              className="flex-1 bg-surface-container-high border border-outline-variant/25 rounded-xl px-3.5 py-2 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('creator-studio', { transition: 'slide_up' })}
                className="px-3.5 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface-variant hover:text-on-surface"
              >
                Open Full Studio
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-on-primary-container text-xs font-bold hover:opacity-95"
              >
                Commit to Vault
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Main 12-Col Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 9 Columns: Active Vault Table */}
        <section className="xl:col-span-9 rounded-2xl bg-surface-container border border-outline-variant/20 overflow-hidden flex flex-col">
          {/* Vault Table Toolbar */}
          <div className="p-4 sm:p-5 border-b border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-lowest/40">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-xl">folder_shared</span>
                <span className="font-headline font-bold text-sm text-on-surface tracking-tight">
                  Active Vault: <span className="text-primary">RAW_DATASETS_2024</span>
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-tertiary/15 text-tertiary border border-tertiary/25">
                High Security
              </span>
            </div>

            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-1.5 mr-1">
                  <button
                    type="button"
                    onClick={() => handleBulkPermission('Public')}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-bold hover:bg-emerald-500/25"
                  >
                    Set Public
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkPermission('Private')}
                    className="px-2 py-1 rounded-lg bg-error/15 text-error text-[11px] font-bold hover:bg-error/25"
                  >
                    Lock Private
                  </button>
                </div>
              )}
              <div className="relative flex-1 sm:w-56">
                <span className="material-symbols-outlined text-base text-outline absolute left-3 top-1/2 -translate-y-1/2">
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter filename or tag..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container-lowest/25">
                  <th className="py-3.5 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all assets"
                      className="rounded border-outline-variant accent-primary cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-3">Asset Name</th>
                  <th className="py-3.5 px-3">Permissions</th>
                  <th className="py-3.5 px-3 hidden md:table-cell">Tags</th>
                  <th className="py-3.5 px-3 hidden sm:table-cell">Last Modified</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-sm">
                {filteredAssets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-on-surface-variant text-sm">
                      No vault assets match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredAssets.map((asset) => {
                    const checked = selectedIds.includes(asset.id);
                    const iconCfg = KIND_ICON_MAP[asset.kind];
                    return (
                      <tr
                        key={asset.id}
                        className={`transition-colors ${
                          checked ? 'bg-primary/5' : 'hover:bg-surface-container-high/50'
                        }`}
                      >
                        <td className="py-4 pl-5 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(asset.id)}
                            aria-label={`Select ${asset.name}`}
                            className="rounded border-outline-variant accent-primary cursor-pointer"
                          />
                        </td>
                        <td className="py-4 px-3">
                          <div className="flex items-center gap-3 min-w-[210px]">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconCfg.toneClass}`}
                            >
                              <span className="material-symbols-outlined text-lg">
                                {iconCfg.icon}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-on-surface truncate">
                                {asset.name}
                              </div>
                              <div className="text-[11px] text-on-surface-variant">
                                {asset.sizeLabel} • {asset.metaLabel}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-3">
                          <select
                            value={asset.permission}
                            onChange={(e) =>
                              updateVaultAssetPermission(
                                asset.id,
                                e.target.value as VaultPermissionLevel
                              )
                            }
                            aria-label={`Permission for ${asset.name}`}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer focus:outline-none ${PERMISSION_STYLES[asset.permission]}`}
                          >
                            <option value="Public" className="bg-surface text-on-surface">
                              Public
                            </option>
                            <option value="Subscriber" className="bg-surface text-on-surface">
                              Subscriber
                            </option>
                            <option value="Private" className="bg-surface text-on-surface">
                              Private
                            </option>
                          </select>
                        </td>
                        <td className="py-4 px-3 hidden md:table-cell">
                          <div className="flex flex-wrap gap-1.5">
                            {asset.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-0.5 rounded-md bg-surface-container-high text-on-surface-variant text-[11px] font-medium"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-3 text-xs text-on-surface-variant hidden sm:table-cell whitespace-nowrap">
                          {asset.lastModified}
                        </td>
                        <td className="py-4 pl-3 pr-5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                showToast(`Integrity verified for ${asset.name} (SHA-256 OK).`, 'success')
                              }
                              title="Verify checksum"
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors"
                            >
                              <span className="material-symbols-outlined text-lg">verified</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteVaultAssets([asset.id])}
                              title="Remove from vault"
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
                            >
                              <span className="material-symbols-outlined text-lg">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="px-5 py-3.5 border-t border-outline-variant/15 flex items-center justify-between text-xs text-on-surface-variant bg-surface-container-lowest/30">
            <span>
              Showing <strong className="text-on-surface">{filteredAssets.length}</strong> of{' '}
              <strong className="text-on-surface">{vaultAssets.length}</strong> indexed vault records
            </span>
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('vault-permission-guard')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="text-primary font-semibold hover:underline flex items-center gap-1"
            >
              <span>Vault Access Controls</span>
              <span className="material-symbols-outlined text-sm">arrow_downward</span>
            </button>
          </div>
        </section>

        {/* Right 3 Columns: Storage Capacity + Knowledge Chain */}
        <aside className="xl:col-span-3 flex flex-col gap-6">
          {/* Storage Capacity Meter */}
          <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Storage Capacity
              </span>
              <span className="text-xs font-bold text-primary">68.1%</span>
            </div>
            <div className="flex items-baseline gap-1.5 mb-3">
              <span className="font-headline text-2xl font-extrabold text-on-surface">340.5 GB</span>
              <span className="text-xs text-on-surface-variant">/ 500 GB</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-tertiary"
                style={{ width: '68.1%' }}
              />
            </div>
            <p className="text-[11px] text-on-surface-variant leading-relaxed">
              AES-256 encrypted archival storage across 3 redundant university nodes.
            </p>
          </div>

          {/* Knowledge Chain Real-Time Audit Log */}
          <div className="p-5 rounded-2xl bg-surface-container border border-outline-variant/20 flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-headline font-bold text-sm text-on-surface">Knowledge Chain</h2>
                <p className="text-[11px] text-on-surface-variant">Immutable audit ledger</p>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            <div className="space-y-4 flex-1">
              {auditLogs.slice(0, 5).map((entry) => {
                const dotClass =
                  entry.tone === 'error'
                    ? 'bg-error'
                    : entry.tone === 'tertiary'
                      ? 'bg-tertiary'
                      : entry.tone === 'primary'
                        ? 'bg-primary'
                        : 'bg-outline';
                return (
                  <div key={entry.id} className="flex gap-3">
                    <div className="flex flex-col items-center pt-1.5">
                      <span className={`w-2 h-2 rounded-full ${dotClass}`} />
                      <span className="w-px flex-1 bg-outline-variant/25 mt-1.5" />
                    </div>
                    <div className="pb-1 min-w-0">
                      <div className="text-xs font-bold text-on-surface leading-snug">
                        {entry.title}
                      </div>
                      <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                        <span className="text-on-surface font-medium">{entry.actor}</span>{' '}
                        {entry.description}{' '}
                        {entry.highlight && (
                          <span className="text-primary font-semibold">{entry.highlight}</span>
                        )}
                      </p>
                      <div className="text-[10px] uppercase tracking-wider text-outline mt-1 font-semibold">
                        {entry.timestamp}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom 2-Column Row: Permission Guard & API Access Point */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Permission Guard */}
        <section
          id="vault-permission-guard"
          className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">shield</span>
              </div>
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Creator Vault Guard
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Control dataset visibility and subscriber export rules for your vault
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-primary whitespace-nowrap">
              Creator Policies
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-high/60 border border-outline-variant/15">
              <div>
                <div className="text-sm font-bold text-on-surface">Subscription Gating</div>
                <p className="text-xs text-on-surface-variant">
                  Require verified Pro Scholar credentials for raw manuscript exports
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={permissionGuards.subscriptionGating}
                onClick={() => togglePermissionGuard('subscriptionGating')}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  permissionGuards.subscriptionGating ? 'bg-primary' : 'bg-outline-variant/50'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-surface shadow transition-transform ${
                    permissionGuards.subscriptionGating ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-high/60 border border-outline-variant/15">
              <div>
                <div className="text-sm font-bold text-on-surface">IP Whitelisting</div>
                <p className="text-xs text-on-surface-variant">
                  Restrict private vault endpoints to approved campus CIDR subnets
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={permissionGuards.ipWhitelisting}
                onClick={() => togglePermissionGuard('ipWhitelisting')}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  permissionGuards.ipWhitelisting ? 'bg-primary' : 'bg-outline-variant/50'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-surface shadow transition-transform ${
                    permissionGuards.ipWhitelisting ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* API Access Point */}
        <section className="p-5 sm:p-6 rounded-2xl bg-surface-container border border-outline-variant/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-tertiary/15 text-tertiary flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">api</span>
              </div>
              <div>
                <h2 className="font-headline font-bold text-base text-on-surface">
                  API Access Point
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Programmatic read/sync endpoint for computational notebooks
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 font-mono text-xs text-on-surface-variant mb-4 flex items-center justify-between gap-2">
              <span className="truncate">https://vault.okkhor.org/v2/RAW_DATASETS_2024</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-bold shrink-0">
                TLS 1.3
              </span>
            </div>

            {generatedToken && (
              <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 mb-4 flex items-center justify-between gap-3">
                <code className="text-xs font-mono text-primary truncate">
                  {generatedToken.slice(0, 14)}••••••••{generatedToken.slice(-4)}
                </code>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="px-2.5 py-1 rounded-lg bg-primary text-on-primary-container text-[11px] font-bold shrink-0 hover:opacity-90"
                >
                  Copy Token
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-on-surface-variant">
              Scoped to read-only dataset manifests • Rotates every 90 days
            </span>
            <button
              type="button"
              onClick={handleGenerateToken}
              className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-on-surface hover:border-primary hover:text-primary transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">key</span>
              <span>{generatedToken ? 'Rotate Auth Token' : 'Generate Auth Token'}</span>
            </button>
          </div>
        </section>
      </div>
    </ScholarOsShell>
  );
};

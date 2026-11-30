import React, { useEffect, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useApp } from '../../context/AppContext';
import { PlatformSystemConfig } from '../../types/adminRbac';
import { AdminPanelShell } from '../AdminPanelShell';

const DEFAULT_CONFIG: PlatformSystemConfig = {
  language: 'en',
  mfaEnabled: true,
  sessionTimeout: '30 Minutes',
  rateLimit: '10k req/min',
  autoBackups: true,
  biometricsEnabled: false,
  gatewayKeyMasked: 'okk_gw_••••••••••••0000',
  gatewayKeyRotatedAt: 'Recently verified',
};

export const AdminSystemSettingsScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const {
    session,
    governance,
    refreshGovernance,
    savePlatformSystemConfig,
    rotateGatewayKey,
  } = useAdminAuth();

  const [draft, setDraft] = useState<PlatformSystemConfig>(DEFAULT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    if (session && !governance) {
      void refreshGovernance();
    }
  }, [session, governance, refreshGovernance]);

  useEffect(() => {
    if (governance?.systemConfig) {
      setDraft(governance.systemConfig);
    }
  }, [governance?.systemConfig]);

  const handleSave = async () => {
    setSaving(true);
    const res = await savePlatformSystemConfig({
      language: draft.language,
      mfaEnabled: draft.mfaEnabled,
      sessionTimeout: draft.sessionTimeout,
      rateLimit: draft.rateLimit,
      autoBackups: draft.autoBackups,
      biometricsEnabled: draft.biometricsEnabled,
    });
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Could not save system settings.', 'warning');
      return;
    }
    showToast('Platform system configuration saved and recorded in audit trail.', 'success');
  };

  const handleDiscard = () => {
    if (governance?.systemConfig) {
      setDraft(governance.systemConfig);
    }
    showToast('Reverted unsaved system setting edits.', 'info');
  };

  const handleRotateKey = async () => {
    setRotating(true);
    const res = await rotateGatewayKey();
    setRotating(false);
    if (!res.ok) {
      showToast(res.error || 'Could not rotate gateway credential.', 'warning');
      return;
    }
    showToast('Rotated platform API gateway credential reference on server.', 'success');
  };

  return (
    <AdminPanelShell
      activeScreen="admin-settings"
      sidebarTitle="Okkhor Admin"
      sidebarSubtitle="System Settings"
      sidebarIcon="tune"
    >
      {/* Header + Bilingual Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-on-surface-variant mb-1">
            Okkhor Admin / Operations &amp; RBAC / System Settings
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
            Platform System Configuration
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Control authentication policy, server-managed gateway credentials, rate limits, and bilingual defaults.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-surface-container-high border border-outline-variant/25 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, language: 'en' }))}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              draft.language === 'en'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, language: 'bn' }))}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              draft.language === 'bn'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            বাংলা (Bangla)
          </button>
        </div>
      </div>

      {/* 2x2 Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        {/* Security & Access */}
        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Security &amp; Session Policy
            </h2>
            <span className="material-symbols-outlined text-primary">shield_lock</span>
          </div>

          <div className="flex items-center justify-between gap-4 py-2 border-b border-outline-variant/15">
            <div>
              <p className="text-sm font-semibold text-on-surface">Enforce Admin MFA</p>
              <p className="text-xs text-on-surface-variant">
                Require two-factor challenge for privileged governance mutations.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.mfaEnabled}
              onClick={() => setDraft((prev) => ({ ...prev, mfaEnabled: !prev.mfaEnabled }))}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                draft.mfaEnabled ? 'bg-primary' : 'bg-surface-container-high border border-outline-variant/30'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-on-primary transition-transform absolute top-1 ${
                  draft.mfaEnabled ? 'translate-x-6' : 'translate-x-1 bg-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-2 border-b border-outline-variant/15">
            <div>
              <p className="text-sm font-semibold text-on-surface">Admin Session Timeout</p>
              <p className="text-xs text-on-surface-variant">
                Auto-expire idle bearer tokens from memory.
              </p>
            </div>
            <select
              value={draft.sessionTimeout}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  sessionTimeout: e.target.value as PlatformSystemConfig['sessionTimeout'],
                }))
              }
              aria-label="Admin session timeout"
              className="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-xs font-bold text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="15 Minutes">15 Minutes</option>
              <option value="30 Minutes">30 Minutes</option>
              <option value="1 Hour">1 Hour</option>
            </select>
          </div>

          <div className="pt-1 flex items-center justify-between">
            <span className="text-xs text-on-surface-variant">
              Inspect role matrix and security events
            </span>
            <button
              type="button"
              onClick={() => navigate('permissions', { transition: 'none' })}
              className="text-xs font-bold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              View RBAC Audit Log
            </button>
          </div>
        </div>

        {/* API Gateway Control */}
        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-bold text-on-surface">
              API Gateway &amp; Rate Control
            </h2>
            <span className="material-symbols-outlined text-primary">api</span>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                Server-Managed Gateway Reference
              </span>
              <span className="text-[11px] text-on-surface-variant">{draft.gatewayKeyRotatedAt}</span>
            </div>
            <div className="flex items-center justify-between gap-3 mt-1.5">
              <code className="font-mono text-xs font-bold text-on-surface truncate">
                {draft.gatewayKeyMasked}
              </code>
              <button
                type="button"
                onClick={handleRotateKey}
                disabled={rotating}
                className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/30 text-xs font-bold text-on-surface hover:border-primary disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {rotating ? 'Rotating...' : 'Rotate Credential'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <div>
              <p className="text-sm font-semibold text-on-surface">Edge Rate Limit Tier</p>
              <p className="text-xs text-on-surface-variant">
                Protects scholar ingestion and learner search endpoints.
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-surface-container-high border border-outline-variant/25 p-0.5 shrink-0">
              {(['5k req/min', '10k req/min', '25k req/min'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, rateLimit: tier }))}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                    draft.rateLimit === tier
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tier.replace(' req/min', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-on-surface-variant pt-1 border-t border-outline-variant/15 flex items-center justify-between">
            <span>Active Webhook Endpoints</span>
            <span className="font-bold text-on-surface tabular-nums">3 Verified (TLS 1.3)</span>
          </div>
        </div>

        {/* Platform Environment */}
        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Infrastructure &amp; Backups
            </h2>
            <span className="material-symbols-outlined text-tertiary">dns</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/15">
              <span className="text-on-surface-variant block">Primary Region</span>
              <span className="font-bold text-on-surface mt-1 block">asia-south1 (Dhaka Edge)</span>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/15">
              <span className="text-on-surface-variant block">Archive Storage</span>
              <span className="font-bold text-on-surface mt-1 block tabular-nums">14.2 TB / 25 TB</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-outline-variant/15">
            <div>
              <p className="text-sm font-semibold text-on-surface">Automated Nightly Snapshots</p>
              <p className="text-xs text-on-surface-variant">
                Encrypted geo-redundant catalog backups at 02:00 BST.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.autoBackups}
              onClick={() => setDraft((prev) => ({ ...prev, autoBackups: !prev.autoBackups }))}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                draft.autoBackups ? 'bg-primary' : 'bg-surface-container-high border border-outline-variant/30'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-on-primary transition-transform absolute top-1 ${
                  draft.autoBackups ? 'translate-x-6' : 'translate-x-1 bg-on-surface-variant'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Authentication Protocol */}
        <div className="bg-surface-container rounded-2xl border border-outline-variant/20 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Identity &amp; Authentication Protocols
            </h2>
            <span className="material-symbols-outlined text-primary">fingerprint</span>
          </div>

          <div className="flex items-center justify-between gap-4 py-2 border-b border-outline-variant/15">
            <div>
              <p className="text-sm font-semibold text-on-surface">Institutional SSO / SAML 2.0</p>
              <p className="text-xs text-on-surface-variant">
                Manage university federation and staff access scopes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('permissions', { transition: 'none' })}
              className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary whitespace-nowrap shrink-0"
            >
              Configure SSO
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-1">
            <div>
              <p className="text-sm font-semibold text-on-surface">Hardware Passkeys &amp; Biometrics</p>
              <p className="text-xs text-on-surface-variant">
                Allow WebAuthn keys for Super Admin &amp; Finance Manager logins.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.biometricsEnabled}
              onClick={() =>
                setDraft((prev) => ({ ...prev, biometricsEnabled: !prev.biometricsEnabled }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                draft.biometricsEnabled
                  ? 'bg-primary'
                  : 'bg-surface-container-high border border-outline-variant/30'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-on-primary transition-transform absolute top-1 ${
                  draft.biometricsEnabled ? 'translate-x-6' : 'translate-x-1 bg-on-surface-variant'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="bg-surface-container rounded-2xl border border-outline-variant/20 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-on-surface-variant">
          All system configuration updates require <span className="font-bold text-on-surface">roles:manage</span> permission and are recorded on the server.
        </p>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDiscard}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-surface-container-high border border-outline-variant/25 text-xs font-bold text-on-surface hover:border-primary whitespace-nowrap shrink-0"
          >
            Discard Changes
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving...' : 'Save System Changes'}
          </button>
        </div>
      </div>
    </AdminPanelShell>
  );
};

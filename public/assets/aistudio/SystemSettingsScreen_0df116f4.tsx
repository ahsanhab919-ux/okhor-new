import { useState } from 'react';
import { ScreenId, SystemConfigState, TransitionType } from '../types';
import { AdminShell } from '../components/layout/AdminShell';

interface SystemSettingsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  config: SystemConfigState;
  onSaveConfig: (next: SystemConfigState) => void;
}

export function SystemSettingsScreen({
  onNavigate,
  onNotify,
  config,
  onSaveConfig,
}: SystemSettingsScreenProps) {
  const [draft, setDraft] = useState<SystemConfigState>(config);
  const [keyRevealed, setKeyRevealed] = useState(false);

  const handleLanguageSet = (lang: 'en' | 'bn') => {
    setDraft((prev) => ({ ...prev, language: lang }));
    onSaveConfig({ ...draft, language: lang });
  };

  const handleCopyApiKey = async () => {
    const sampleKey = 'sk_live_okkhor_99482_prod_39k2';
    try {
      await navigator.clipboard.writeText(sampleKey);
      onNotify('API Key Copied', 'Production API key copied to clipboard.');
    } catch {
      onNotify('API Key Ready', 'Key: sk_live_••••••••39k2', 'info');
    }
  };

  const handleDiscard = () => {
    setDraft(config);
    onNotify('Changes Discarded', 'Reverted unsaved configuration changes.', 'info');
  };

  const handleSave = () => {
    onSaveConfig(draft);
    onNotify('System Settings Saved', 'Global infrastructure and security parameters updated.');
  };

  return (
    <AdminShell
      activeScreen="settings"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={draft.language}
      onToggleLanguage={() => handleLanguageSet(draft.language === 'en' ? 'bn' : 'en')}
      brandIcon="deployed_code"
      topBarTitle="System Configuration"
      topBarTabs={[
        { label: 'Dashboard', target: 'dashboard', active: false },
        { label: 'Analytics', target: 'analytics', active: false },
      ]}
      showNewPipelineButton={false}
    >
      <div className="p-6 lg:p-8 max-w-7xl mx-auto pb-28">
        {/* Hero Title & Language Toggle */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
          <div>
            <h2 className="text-3xl lg:text-4xl font-extrabold font-headline tracking-tight text-white mb-2">
              {draft.language === 'bn' ? 'গ্লোবাল প্যারামিটার কনফিগার করুন' : 'Configure Global Parameters'}
            </h2>
            <p className="text-[#c2c6d6] max-w-xl text-sm">
              Manage platform infrastructure, authentication protocols, and security layers. Changes impact all production environments.
            </p>
          </div>
          <div className="bg-[#1c2026] rounded-xl p-1.5 flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleLanguageSet('en')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                draft.language === 'en'
                  ? 'bg-[#31353c] text-[#adc6ff]'
                  : 'text-[#c2c6d6] hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSet('bn')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                draft.language === 'bn'
                  ? 'bg-[#31353c] text-[#adc6ff]'
                  : 'text-[#c2c6d6] hover:text-white'
              }`}
            >
              বাংলা (Bangla)
            </button>
          </div>
        </div>

        {/* Settings Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Security Card */}
          <div className="md:col-span-8 bg-[#1c2026] rounded-xl p-6 lg:p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <span className="material-symbols-outlined text-8xl">verified_user</span>
            </div>
            <h3 className="text-xl font-bold font-headline text-white mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#adc6ff]">security</span>
              Security &amp; Access
            </h3>
            <div className="space-y-8 relative">
              <div className="flex items-center justify-between gap-4">
                <div className="max-w-md">
                  <p className="text-white font-semibold mb-1">Multi-Factor Authentication (MFA)</p>
                  <p className="text-sm text-[#c2c6d6]">
                    Require all administrative accounts to use hardware keys or TOTP applications.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.mfaEnabled}
                  aria-label="Toggle Multi-Factor Authentication"
                  onClick={() => setDraft((prev) => ({ ...prev, mfaEnabled: !prev.mfaEnabled }))}
                  className={`w-12 h-6 rounded-full relative flex items-center px-1 transition-colors shrink-0 ${
                    draft.mfaEnabled ? 'bg-[#adc6ff]/25 justify-end' : 'bg-[#31353c] justify-start'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full transition-colors ${
                      draft.mfaEnabled ? 'bg-[#adc6ff]' : 'bg-[#8c909f]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="max-w-md">
                  <p className="text-white font-semibold mb-1">Session Timeout</p>
                  <p className="text-sm text-[#c2c6d6]">
                    Duration of inactivity before an admin is automatically logged out.
                  </p>
                </div>
                <select
                  value={draft.sessionTimeout}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      sessionTimeout: e.target.value as SystemConfigState['sessionTimeout'],
                    }))
                  }
                  aria-label="Session timeout duration"
                  className="bg-[#262a31] border-none text-[#dfe2eb] text-sm rounded-lg focus:ring-2 focus:ring-[#adc6ff]/50 w-36 py-2.5 px-3 outline-none"
                >
                  <option>15 Minutes</option>
                  <option>30 Minutes</option>
                  <option>1 Hour</option>
                </select>
              </div>

              <div className="pt-2 flex gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('permissions', 'push')}
                  className="bg-[#262a31] hover:bg-[#31353c] text-[#dfe2eb] text-sm font-semibold px-6 py-3 rounded-lg flex items-center gap-2 transition-all"
                >
                  <span className="material-symbols-outlined text-sm">history</span>
                  <span>View System Audit Log</span>
                </button>
              </div>
            </div>
          </div>

          {/* API Settings */}
          <div className="md:col-span-4 bg-[#1c2026] rounded-xl p-6 lg:p-8">
            <h3 className="text-xl font-bold font-headline text-white mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#ffb786]">api</span>
              API Control
            </h3>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-[#c2c6d6] uppercase tracking-widest mb-2">
                  Production Key
                </label>
                <div className="bg-[#262a31] p-3 rounded-lg flex items-center justify-between font-mono text-sm text-[#adc6ff]">
                  <button
                    type="button"
                    onClick={() => setKeyRevealed((prev) => !prev)}
                    className="truncate text-left hover:text-white"
                    title="Click to toggle preview"
                  >
                    {keyRevealed ? 'sk_live_99482_39k2' : 'sk_live_••••••••39k2'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyApiKey}
                    aria-label="Copy API key"
                    className="text-[#c2c6d6] hover:text-white transition-colors ml-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">content_copy</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    onNotify('Webhook Listeners', '4 active HTTPS webhook endpoints delivering events.', 'info')
                  }
                  className="w-full text-left flex items-center gap-3 p-3 bg-[#262a31] rounded-lg hover:bg-[#31353c] transition-all"
                >
                  <span className="material-symbols-outlined text-[#c2c6d6]">webhook</span>
                  <div>
                    <p className="text-sm font-semibold text-white">Webhook Endpoints</p>
                    <p className="text-[11px] text-[#c2c6d6]">4 Active listeners</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextLimit = draft.rateLimit === '5k req/min' ? '10k req/min' : '5k req/min';
                    setDraft((prev) => ({ ...prev, rateLimit: nextLimit }));
                    onNotify('Rate Limit Adjusted', `Gateway throughput set to ${nextLimit}.`, 'info');
                  }}
                  className="w-full text-left flex items-center gap-3 p-3 bg-[#262a31] rounded-lg hover:bg-[#31353c] transition-all"
                >
                  <span className="material-symbols-outlined text-[#c2c6d6]">data_thresholding</span>
                  <div>
                    <p className="text-sm font-semibold text-white">Rate Limiting</p>
                    <p className="text-[11px] text-[#c2c6d6] font-mono tabular-nums">
                      Current: {draft.rateLimit}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Platform Environment */}
          <div className="md:col-span-6 bg-[#1c2026] rounded-xl p-6 lg:p-8">
            <h3 className="text-xl font-bold font-headline text-white mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#adc6ff]">dns</span>
              Platform Environment
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#262a31] p-4 rounded-lg">
                  <p className="text-xs text-[#c2c6d6] font-bold uppercase mb-1">Region</p>
                  <p className="text-white font-medium text-sm">Asia-South1 (Mumbai)</p>
                </div>
                <div className="bg-[#262a31] p-4 rounded-lg">
                  <p className="text-xs text-[#c2c6d6] font-bold uppercase mb-1">Storage</p>
                  <p className="text-white font-medium text-sm tabular-nums">84% of 5.0 TB used</p>
                </div>
              </div>
              <div className="bg-[#262a31] p-4 rounded-lg flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">Automatic Backups</p>
                  <p className="text-xs text-[#c2c6d6]">Daily at 03:00 UTC</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.autoBackups}
                  aria-label="Toggle Automatic Backups"
                  onClick={() => setDraft((prev) => ({ ...prev, autoBackups: !prev.autoBackups }))}
                  className={`w-11 h-6 rounded-full relative flex items-center px-1 transition-colors ${
                    draft.autoBackups ? 'bg-[#ffb786]/25 justify-end' : 'bg-[#31353c] justify-start'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full transition-colors ${
                      draft.autoBackups ? 'bg-[#ffb786]' : 'bg-[#8c909f]'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Auth Integration */}
          <div className="md:col-span-6 bg-[#1c2026] rounded-xl p-6 lg:p-8">
            <h3 className="text-xl font-bold font-headline text-white mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#adc6ff]">key</span>
              Authentication Protocol
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {/* SSO / SAML clickable card -> Permissions & Access Control (push per prompt.txt) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('permissions', 'push')}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('permissions', 'push')}
                className="border border-[#424754]/40 p-5 rounded-xl flex flex-col items-center justify-center text-center hover:bg-[#262a31] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-3xl mb-2 text-[#adc6ff]">login</span>
                <p className="text-sm font-bold text-white">SSO / SAML</p>
                <p className="text-xs text-[#adc6ff] mt-1">Configured</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, biometricsEnabled: !prev.biometricsEnabled }));
                  onNotify(
                    'Biometric WebAuthn',
                    draft.biometricsEnabled ? 'Biometrics disabled.' : 'Biometrics policy enabled.',
                    'info',
                  );
                }}
                className={`border border-[#424754]/40 p-5 rounded-xl flex flex-col items-center justify-center text-center hover:bg-[#262a31] transition-all ${
                  draft.biometricsEnabled ? 'opacity-100 border-[#adc6ff]/40' : 'opacity-70'
                }`}
              >
                <span className="material-symbols-outlined text-3xl mb-2">fingerprint</span>
                <p className="text-sm font-bold text-white">Biometrics</p>
                <p className="text-xs text-[#c2c6d6] mt-1">
                  {draft.biometricsEnabled ? 'Enabled' : 'Enterprise Only'}
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 lg:left-64 right-0 h-20 bg-[#10141a]/90 backdrop-blur-md border-t border-[#424754]/20 flex items-center justify-end px-6 lg:px-12 z-30">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleDiscard}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-[#c2c6d6] hover:text-white transition-all whitespace-nowrap"
          >
            Discard Changes
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="technical-gradient text-[#00285d] px-8 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-[#adc6ff]/20 hover:brightness-105 active:scale-95 transition-all whitespace-nowrap"
          >
            Save System Changes
          </button>
        </div>
      </div>
    </AdminShell>
  );
}

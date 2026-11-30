import { useMemo, useState } from 'react';
import { ScholarProfile, ScreenId, TransitionType } from '../types';
import { AdminShell } from '../components/layout/AdminShell';
import { AvatarImage } from '../components/ui/AvatarImage';

interface ScholarManagementScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
  language: 'en' | 'bn';
  onToggleLanguage: () => void;
  scholars: ScholarProfile[];
  onApproveScholar: (id: string) => void;
}

export function ScholarManagementScreen({
  onNavigate,
  onNotify,
  language,
  onToggleLanguage,
  scholars,
  onApproveScholar,
}: ScholarManagementScreenProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Verified' | 'Pending'>('All');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(scholars[1]?.id ?? scholars[0]?.id ?? '');

  const disciplines = useMemo(
    () => ['All', ...Array.from(new Set(scholars.map((s) => s.discipline)))],
    [scholars],
  );

  const filteredScholars = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return scholars.filter((s) => {
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchesDiscipline = disciplineFilter === 'All' || s.discipline === disciplineFilter;
      const matchesQuery =
        !q || s.name.toLowerCase().includes(q) || s.discipline.toLowerCase().includes(q);
      return matchesStatus && matchesDiscipline && matchesQuery;
    });
  }, [scholars, statusFilter, disciplineFilter, searchQuery]);

  const selectedScholar =
    scholars.find((s) => s.id === selectedId) ?? filteredScholars[0] ?? scholars[0];

  const pendingQueueCount = 13 + scholars.filter((s) => s.status === 'Pending').length;

  return (
    <AdminShell
      activeScreen="scholars"
      onNavigate={onNavigate}
      onNotify={onNotify}
      language={language}
      onToggleLanguage={onToggleLanguage}
      brandIcon="school"
      topBarSearchPlaceholder="Search scholars or disciplines..."
      topBarSearchValue={searchQuery}
      onTopBarSearchChange={setSearchQuery}
      topBarTabs={[
        { label: 'Management', target: 'scholars', active: true },
        { label: 'Audit Logs', target: 'permissions', active: false },
      ]}
      pipelineButtonStyle="primary"
    >
      <div className="p-6 lg:p-8 max-w-[1440px] mx-auto pb-12">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-3xl font-extrabold font-headline text-white tracking-tight">
              Scholar Management
            </h2>
            <p className="text-[#c2c6d6] mt-1 text-sm">
              Review, verify, and monitor intellectual contributions across the ecosystem.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex bg-[#181c22] p-1 rounded-lg">
              {(['All', 'Verified', 'Pending'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors whitespace-nowrap ${
                    statusFilter === tab
                      ? 'bg-[#1c2026] text-[#adc6ff]'
                      : 'text-[#c2c6d6] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative">
              <select
                value={disciplineFilter}
                onChange={(e) => setDisciplineFilter(e.target.value)}
                aria-label="Filter by discipline"
                className="px-4 py-2 bg-[#262a31] text-[#dfe2eb] rounded-lg hover:bg-[#353940] transition-colors border border-[#424754]/20 text-sm font-semibold outline-none"
              >
                {disciplines.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All Disciplines' : d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Layout Grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* Left Column: Active Scholar Cards */}
          <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredScholars.map((scholar) => {
              const isSelected = selectedScholar?.id === scholar.id;
              return (
                <div
                  key={scholar.id}
                  className={`group bg-[#1c2026] rounded-xl p-5 border transition-all duration-200 relative overflow-hidden ${
                    isSelected ? 'border-[#adc6ff]/50' : 'border-transparent hover:border-[#adc6ff]/20'
                  }`}
                >
                  <div className="absolute top-0 right-0 p-4">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        scholar.status === 'Verified' ? 'text-[#ffb786]' : 'text-[#c2c6d6]'
                      }`}
                    >
                      {scholar.status === 'Verified' && (
                        <span className="material-symbols-outlined material-symbols-filled text-[14px]">
                          verified
                        </span>
                      )}
                      {scholar.status}
                    </span>
                  </div>

                  <div className="flex items-start gap-4 mb-6 pr-16">
                    <AvatarImage
                      src={scholar.avatar}
                      alt={scholar.name}
                      initials={scholar.name.slice(0, 2).toUpperCase()}
                      className="w-14 h-14 rounded-xl object-cover ring-2 ring-[#262a31]"
                    />
                    <div className="min-w-0">
                      <h3 className="font-headline font-bold text-white text-lg truncate">
                        {scholar.name}
                      </h3>
                      <p className="text-sm text-[#c2c6d6] truncate">{scholar.discipline}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-[#181c22] p-3 rounded-lg border border-[#424754]/15">
                      <p className="text-[10px] uppercase font-bold text-[#c2c6d6] tracking-widest mb-1">
                        Contribution
                      </p>
                      <div className="flex items-baseline gap-1.5 tabular-nums">
                        <span className="text-xl font-headline font-black text-white">
                          {scholar.contribution.toLocaleString()}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            scholar.contributionDelta === 'New'
                              ? 'text-[#ffb786]'
                              : scholar.contributionDelta.startsWith('+')
                                ? 'text-[#adc6ff]'
                                : 'text-[#c2c6d6]'
                          }`}
                        >
                          {scholar.contributionDelta}
                        </span>
                      </div>
                    </div>
                    <div className="bg-[#181c22] p-3 rounded-lg border border-[#424754]/15">
                      <p className="text-[10px] uppercase font-bold text-[#c2c6d6] tracking-widest mb-1">
                        Publications
                      </p>
                      <span className="text-xl font-headline font-black text-white tabular-nums">
                        {String(scholar.publications).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(scholar.id);
                      if (scholar.status === 'Verified') {
                        onNavigate('analytics', 'push');
                      }
                    }}
                    className={
                      scholar.status === 'Pending'
                        ? 'w-full py-2.5 bg-[#4d8eff] text-[#00285d] rounded-lg text-sm font-bold hover:brightness-110 transition-all shadow-lg shadow-[#4d8eff]/15'
                        : 'w-full py-2.5 bg-[#31353c] text-white rounded-lg text-sm font-semibold hover:bg-[#4d8eff] hover:text-[#00285d] transition-all'
                    }
                  >
                    {scholar.status === 'Pending' ? 'Review Profile' : 'View Analytics'}
                  </button>
                </div>
              );
            })}

            {/* Invite Scholar clickable card -> Permissions & Access Control (slide_up per prompt.txt) */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('permissions', 'slide_up')}
              onKeyDown={(e) => e.key === 'Enter' && onNavigate('permissions', 'slide_up')}
              className="bg-[#0a0e14] border-2 border-dashed border-[#424754]/40 rounded-xl p-6 flex flex-col items-center justify-center text-center group cursor-pointer hover:border-[#adc6ff]/60 transition-colors min-h-[240px]"
            >
              <div className="w-12 h-12 rounded-full bg-[#1c2026] flex items-center justify-center mb-3 group-hover:bg-[#adc6ff]/15 transition-colors">
                <span className="material-symbols-outlined text-[#8c909f] group-hover:text-[#adc6ff] transition-colors">
                  person_add
                </span>
              </div>
              <h3 className="font-bold text-[#dfe2eb]">Invite Scholar</h3>
              <p className="text-xs text-[#c2c6d6] max-w-[180px] mt-1">
                Onboard a new intellectual contributor to the platform.
              </p>
            </div>
          </div>

          {/* Right Column: Detail Panel & Audit Timeline */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {selectedScholar && (
              <div className="bg-[#1c2026] rounded-xl p-6 overflow-hidden relative">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-headline font-extrabold text-white">Profile Approval</h3>
                    <p className="text-xs text-[#adc6ff] mt-0.5">{selectedScholar.name}</p>
                  </div>
                  <span className="text-xs text-[#bdc7d9] font-mono tabular-nums">
                    Queue: {pendingQueueCount}
                  </span>
                </div>

                <div className="p-4 bg-[#181c22] rounded-lg border border-[#424754]/20 mb-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-[#31353c] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[#adc6ff]">description</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white">Verification Documents</p>
                      <p className="text-[11px] text-[#c2c6d6] truncate">{selectedScholar.documents}</p>
                    </div>
                    <span className="material-symbols-outlined text-[#ffb786] text-base">
                      {selectedScholar.status === 'Verified' ? 'verified' : 'pending'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={selectedScholar.status === 'Verified'}
                    onClick={() => onApproveScholar(selectedScholar.id)}
                    className="w-full py-3 technical-gradient text-[#00285d] rounded-lg font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-[#adc6ff]/15 hover:brightness-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined">verified_user</span>
                    <span>
                      {selectedScholar.status === 'Verified' ? 'Already Verified' : 'Approve Scholar'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        'Verification Request Sent',
                        `Requested supplementary documentation from ${selectedScholar.name}.`,
                        'info',
                      )
                    }
                    className="w-full mt-3 py-2 text-[#ffb4ab] text-sm font-semibold hover:bg-[#ffb4ab]/10 rounded-lg transition-colors"
                  >
                    Request More Info
                  </button>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-[#c2c6d6] uppercase tracking-widest">
                    Recent Profile Changes
                  </h4>
                  <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#424754]/30">
                    {selectedScholar.recentChanges.map((chg, idx) => (
                      <div key={chg.title} className="relative">
                        <span
                          className={`absolute -left-[22px] top-1 w-3 h-3 rounded-full border-4 border-[#1c2026] ${
                            idx === 0 ? 'bg-[#adc6ff]' : 'bg-[#424754]'
                          }`}
                        />
                        <p className="text-xs font-bold text-white">{chg.title}</p>
                        <p className="text-[11px] text-[#c2c6d6]">{chg.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-[#1c2026] rounded-xl p-6">
              <h3 className="font-headline font-extrabold text-white mb-4">Network Health</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest text-[#c2c6d6] mb-1.5">
                    <span>Avg. Contribution Score</span>
                    <span className="text-white font-mono tabular-nums">1,420</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#262a31] rounded-full overflow-hidden">
                    <div className="h-full bg-[#adc6ff] rounded-full w-[72%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest text-[#c2c6d6] mb-1.5">
                    <span>Verification Velocity</span>
                    <span className="text-white font-mono tabular-nums">85%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#262a31] rounded-full overflow-hidden">
                    <div className="h-full bg-[#ffb786] rounded-full w-[85%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

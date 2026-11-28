import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { PlayerMode } from '../types/okkhor';
import { SmartImage } from './SmartImage';

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const EpisodePlayerModal: React.FC = () => {
  const { playerState, closePlayer, openPlayer, episodes, showToast } = useApp();
  const episode = episodes.find((e) => e.id === playerState.episodeId) ?? episodes[0];

  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(84);
  const [playbackSpeed, setPlaybackSpeed] = useState<'1.0x' | '1.25x' | '1.5x'>('1.0x');
  const [showBanglaOverlay, setShowBanglaOverlay] = useState(true);

  useEffect(() => {
    if (!playerState.open) return;
    setIsPlaying(playerState.mode !== 'transcript');
    setElapsed(64);
  }, [playerState.open, playerState.mode, playerState.episodeId]);

  useEffect(() => {
    if (!playerState.open || !isPlaying) return;
    const stepMs = playbackSpeed === '1.5x' ? 660 : playbackSpeed === '1.25x' ? 800 : 1000;
    const timer = window.setInterval(() => {
      setElapsed((prev) => (prev + 1 >= episode.audioDurationSeconds ? 0 : prev + 1));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [playerState.open, isPlaying, playbackSpeed, episode.audioDurationSeconds]);

  if (!playerState.open) return null;

  const progressPct = Math.min(100, Math.round((elapsed / episode.audioDurationSeconds) * 100));

  const switchMode = (mode: PlayerMode) => {
    openPlayer(mode, episode.id);
  };

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-okkhor-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${episode.title} Study Reader`}
    >
      <div className="w-full max-w-3xl bg-surface-container border border-outline-variant/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/25 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
              {episode.episodeCode} • {episode.discipline}
            </span>
            <h3 className="font-headline font-bold text-lg text-on-surface truncate">
              {episode.title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center bg-surface-container-high p-1 rounded-lg border border-outline-variant/25">
              {(['transcript', 'audio', 'video'] as PlayerMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`px-3 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                    playerState.mode === m
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={closePlayer}
              aria-label="Close reader"
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
          {playerState.mode === 'video' && (
            <div className="relative rounded-xl overflow-hidden bg-surface-container-lowest aspect-video border border-outline-variant/30">
              <SmartImage
                src={episode.image}
                alt={episode.title}
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-between p-5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded bg-black/60 backdrop-blur-sm text-[11px] font-bold tracking-widest uppercase text-white border border-white/15">
                    4K ARCHIVE LECTURE STREAM
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBanglaOverlay((v) => !v)}
                    className="px-3 py-1 rounded bg-black/60 text-xs font-medium text-white border border-white/20 hover:bg-black/80"
                  >
                    {showBanglaOverlay ? 'Subtitles: EN + বাংলা' : 'Subtitles: EN'}
                  </button>
                </div>
                <div className="space-y-3">
                  {showBanglaOverlay && (
                    <div className="bg-black/75 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10 max-w-xl mx-auto text-center">
                      <p className="text-xs text-white/95 font-bangla">
                        {episode.sections[0]?.banglaNote ||
                          'গবেষণা ও পাণ্ডুলিপি বিশ্লেষণের সমন্বিত ডিজিটাল আর্কাইভ।'}
                      </p>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg hover:opacity-95"
                    >
                      <span className="material-symbols-outlined">
                        {isPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={episode.audioDurationSeconds}
                      value={elapsed}
                      onChange={(e) => setElapsed(Number(e.target.value))}
                      aria-label="Seek lecture timeline"
                      className="flex-1 accent-primary cursor-pointer"
                    />
                    <span className="text-xs font-mono text-white/90">
                      {formatTime(elapsed)} / {formatTime(episode.audioDurationSeconds)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {playerState.mode === 'audio' && (
            <div className="p-6 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-outline-variant/30">
                  <SmartImage src={episode.image} alt={episode.title} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-tertiary">
                    Narrated Archive Audio
                  </p>
                  <h4 className="font-headline font-bold text-base text-on-surface truncate">
                    {episode.authors}
                  </h4>
                  <p className="text-xs text-on-surface-variant">
                    Studio Lossless Synthesis • {episode.duration}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPlaybackSpeed((s) => (s === '1.0x' ? '1.25x' : s === '1.25x' ? '1.5x' : '1.0x'))
                  }
                  className="px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-bold text-primary border border-outline-variant/30"
                >
                  {playbackSpeed}
                </button>
              </div>

              {/* Waveform visual */}
              <div className="flex items-end gap-1 h-12 px-1">
                {Array.from({ length: 40 }).map((_, idx) => {
                  const pct = (idx / 40) * 100;
                  const active = pct <= progressPct;
                  const height = 28 + ((idx * 17) % 72);
                  return (
                    <div
                      key={idx}
                      style={{ height: `${height}%` }}
                      className={`flex-1 rounded-full transition-colors ${
                        active ? 'bg-primary' : 'bg-surface-container-highest'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setElapsed((v) => Math.max(0, v - 15))}
                  className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  aria-label="Rewind 15 seconds"
                >
                  <span className="material-symbols-outlined">replay_10</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shadow"
                >
                  <span className="material-symbols-outlined">
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setElapsed((v) => Math.min(episode.audioDurationSeconds, v + 15))
                  }
                  className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  aria-label="Forward 15 seconds"
                >
                  <span className="material-symbols-outlined">forward_10</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={episode.audioDurationSeconds}
                  value={elapsed}
                  onChange={(e) => setElapsed(Number(e.target.value))}
                  aria-label="Audio scrubber"
                  className="flex-1 accent-primary cursor-pointer"
                />
                <span className="text-xs font-mono text-on-surface-variant">
                  {formatTime(elapsed)} / {formatTime(episode.audioDurationSeconds)}
                </span>
              </div>
            </div>
          )}

          {/* Transcript / Manuscript Reader */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h4 className="font-headline font-bold text-sm uppercase tracking-widest text-on-surface-variant">
                Interactive Transcript & Manuscript Notes
              </h4>
              <button
                type="button"
                onClick={() => showToast(`Exported ${episode.episodeCode} citation sheet.`, 'success')}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">content_copy</span>
                Cite Episode
              </button>
            </div>
            <p className="text-sm leading-relaxed text-on-surface-variant">{episode.summary}</p>
            <div className="space-y-4">
              {episode.sections.map((sec) => (
                <div
                  key={sec.id}
                  className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 space-y-2"
                >
                  <h5 className="font-headline font-bold text-sm text-on-surface">
                    {sec.heading}
                  </h5>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{sec.body}</p>
                  {sec.banglaNote && (
                    <p className="text-sm text-tertiary font-bangla pt-1 border-t border-outline-variant/20">
                      {sec.banglaNote}
                    </p>
                  )}
                  {sec.citation && (
                    <p className="text-[11px] font-mono text-outline">{sec.citation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

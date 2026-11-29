import React from 'react';
import { Episode } from '../types/okkhor';
import { getEpisodeWatchStats } from '../utils/watchProgress';

interface ThumbnailProgressOverlayProps {
  episode?: Pick<Episode, 'audioDurationSeconds'> | null;
  totalSeconds?: number;
  watchedSeconds?: number;
  showStatusTag?: boolean;
  statusPosition?: 'bottom-left' | 'bottom-right';
  barHeightClass?: string;
  className?: string;
}

export const ThumbnailProgressOverlay: React.FC<ThumbnailProgressOverlayProps> = ({
  episode,
  totalSeconds,
  watchedSeconds,
  showStatusTag = true,
  statusPosition = 'bottom-left',
  barHeightClass = 'h-1.5',
  className = '',
}) => {
  const stats = getEpisodeWatchStats(episode ?? totalSeconds, watchedSeconds);
  if (!stats.hasProgress) return null;

  const posClass =
    statusPosition === 'bottom-right' ? 'bottom-2.5 right-2.5' : 'bottom-2.5 left-2.5';

  return (
    <>
      {showStatusTag && (
        <div
          aria-hidden="true"
          className={`absolute ${posClass} z-10 pointer-events-none inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-sm border border-white/15 text-[10px] font-bold leading-none text-white tabular-nums shadow-sm ${className}`}
        >
          {stats.isCompleted ? (
            <>
              <span className="material-symbols-outlined text-[12px] text-emerald-400 material-symbols-filled">
                check_circle
              </span>
              <span className="text-emerald-300">Watched</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              <span>{stats.percent}%</span>
            </>
          )}
        </div>
      )}

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={stats.percent}
        aria-label={
          stats.isCompleted
            ? 'Watched 100%'
            : `${stats.percent}% watched, ${stats.remainingMinutes} min left`
        }
        className={`absolute inset-x-0 bottom-0 ${barHeightClass} bg-black/75 z-10 pointer-events-none overflow-hidden`}
      >
        <div
          className={`h-full transition-all duration-300 ${
            stats.isCompleted ? 'bg-emerald-500' : 'bg-primary'
          }`}
          style={{ width: `${stats.percent}%` }}
        />
      </div>
    </>
  );
};

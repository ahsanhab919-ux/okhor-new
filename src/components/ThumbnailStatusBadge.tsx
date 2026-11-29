import React from 'react';
import { Episode } from '../types/okkhor';

export type ThumbnailReleaseStatus = 'exclusive' | 'coming-soon';

export function getEpisodeStatusBadge(
  episode?: Pick<Episode, 'isExclusive' | 'isComingSoon' | 'releaseWindow'> | null
): { status: ThumbnailReleaseStatus; releaseWindow?: string } | null {
  if (!episode) return null;
  if (episode.isComingSoon) {
    return { status: 'coming-soon', releaseWindow: episode.releaseWindow };
  }
  if (episode.isExclusive) {
    return { status: 'exclusive' };
  }
  return null;
}

interface ThumbnailStatusBadgeProps {
  status: ThumbnailReleaseStatus;
  releaseWindow?: string;
  showReleaseWindow?: boolean;
  compact?: boolean;
  className?: string;
}

export const ThumbnailStatusBadge: React.FC<ThumbnailStatusBadgeProps> = ({
  status,
  releaseWindow,
  showReleaseWindow = false,
  compact = false,
  className = '',
}) => {
  if (status === 'coming-soon') {
    return (
      <span
        title={releaseWindow ? `Premiering ${releaseWindow}` : 'Coming Soon to Okkhor Archive'}
        className={`inline-flex items-center gap-1 rounded bg-indigo-600/95 text-white border border-indigo-300/40 backdrop-blur-sm font-extrabold uppercase tracking-wider shadow-md select-none ${
          compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
        } ${className}`}
      >
        <span
          className={`material-symbols-outlined shrink-0 ${
            compact ? 'text-[11px]' : 'text-[12px]'
          }`}
        >
          upcoming
        </span>
        <span>
          Coming Soon{showReleaseWindow && releaseWindow ? ` · ${releaseWindow}` : ''}
        </span>
      </span>
    );
  }

  return (
    <span
      title="Okkhor Exclusive Monograph"
      className={`inline-flex items-center gap-1 rounded bg-amber-400 text-slate-950 border border-amber-200/70 font-extrabold uppercase tracking-wider shadow-md select-none ${
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
      } ${className}`}
    >
      <span
        className={`material-symbols-outlined material-symbols-filled shrink-0 ${
          compact ? 'text-[11px]' : 'text-[12px]'
        }`}
      >
        workspace_premium
      </span>
      <span>Exclusive</span>
    </span>
  );
};

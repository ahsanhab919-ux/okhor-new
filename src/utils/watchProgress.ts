import { Episode } from '../types/okkhor';

export interface EpisodeWatchStats {
  watchedSeconds: number;
  totalSeconds: number;
  percent: number;
  isCompleted: boolean;
  isInProgress: boolean;
  hasProgress: boolean;
  remainingMinutes: number;
}

export function getEpisodeWatchStats(
  episodeOrDuration?: Pick<Episode, 'audioDurationSeconds'> | number | null,
  watchedSeconds?: number
): EpisodeWatchStats {
  const rawTotal =
    typeof episodeOrDuration === 'number'
      ? episodeOrDuration
      : episodeOrDuration?.audioDurationSeconds;
  const totalSeconds = Math.max(rawTotal || 600, 1);

  const safeWatched =
    typeof watchedSeconds === 'number' && watchedSeconds > 0
      ? Math.min(watchedSeconds, totalSeconds)
      : 0;

  const isCompleted = safeWatched > 0 && safeWatched >= totalSeconds - 5;
  const isInProgress = safeWatched > 0 && !isCompleted;
  const rawPercent = safeWatched > 0 ? Math.round((safeWatched / totalSeconds) * 100) : 0;
  const percent = isCompleted
    ? 100
    : isInProgress
      ? Math.min(99, Math.max(4, rawPercent))
      : 0;
  const remainingMinutes = isInProgress
    ? Math.max(1, Math.ceil((totalSeconds - safeWatched) / 60))
    : 0;

  return {
    watchedSeconds: safeWatched,
    totalSeconds,
    percent,
    isCompleted,
    isInProgress,
    hasProgress: isInProgress || isCompleted,
    remainingMinutes,
  };
}

export function isEpisodeWatched(
  ep?: Pick<Episode, 'audioDurationSeconds'> | null,
  watchedSeconds?: number
): boolean {
  return getEpisodeWatchStats(ep, watchedSeconds).isCompleted;
}

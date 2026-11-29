import { Episode } from '../types/okkhor';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'into',
  'over',
  'across',
  'via',
  'under',
  'modern',
  'beyond',
  'new',
  'high',
  'scale',
  'study',
  'models',
  'model',
]);

function extractTopicTokens(episode: Episode): Set<string> {
  const text = `${episode.title} ${episode.subtitle ?? ''} ${episode.discipline} ${episode.category}`.toLowerCase();
  const tokens = text.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return new Set(tokens);
}

function parseReads(reads: string): number {
  const clean = reads.trim().toLowerCase();
  if (clean.endsWith('k')) return parseFloat(clean.slice(0, -1)) * 1000;
  if (clean.endsWith('m')) return parseFloat(clean.slice(0, -1)) * 1_000_000;
  const num = parseFloat(clean.replace(/,/g, ''));
  return Number.isNaN(num) ? 0 : num;
}

export interface RelatedEpisodeSuggestion {
  episode: Episode;
  matchReason: string;
}

export function getRelatedEpisodes(
  current: Episode,
  allEpisodes: Episode[],
  limit = 6
): RelatedEpisodeSuggestion[] {
  const currentTokens = extractTopicTokens(current);
  const currentDiscipline = current.discipline.toLowerCase();
  const currentCategory = current.category.toLowerCase();

  const scored = allEpisodes
    .filter((ep) => ep.id !== current.id)
    .map((ep) => {
      const sameDiscipline = ep.discipline.toLowerCase() === currentDiscipline;
      const sameCategory = ep.category.toLowerCase() === currentCategory;
      const sameScholar = ep.scholarId === current.scholarId;
      const sameDifficulty = ep.difficulty === current.difficulty;

      let keywordOverlap = 0;
      const candidateTokens = extractTopicTokens(ep);
      for (const token of candidateTokens) {
        if (currentTokens.has(token)) {
          keywordOverlap += 1;
        }
      }

      const score =
        (sameDiscipline ? 60 : 0) +
        (sameCategory ? 24 : 0) +
        (sameScholar ? 12 : 0) +
        (sameDifficulty ? 6 : 0) +
        Math.min(15, keywordOverlap * 5) +
        ep.rating * 1.5 +
        Math.min(3, Math.log10(Math.max(10, parseReads(ep.reads))));

      const matchReason = sameDiscipline
        ? `Same Discipline · ${ep.discipline}`
        : sameCategory
          ? `Related Field · ${ep.category}`
          : sameScholar
            ? `Same Scholar · ${ep.authors}`
            : `${ep.discipline} · ${ep.category}`;

      return { episode: ep, score, matchReason };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ episode, matchReason }) => ({
    episode,
    matchReason,
  }));
}

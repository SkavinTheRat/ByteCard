export type SelfRating = 'know' | 'fuzzy' | 'unknown';

export function applySelfRating(input: {
  isCorrect: boolean;
  baseQuality: number;
  rating: SelfRating | null;
}): number {
  if (!input.isCorrect || input.rating === null) {
    return input.baseQuality;
  }
  if (input.rating === 'fuzzy') {
    return 3;
  }
  if (input.rating === 'unknown') {
    return 2;
  }
  return input.baseQuality;
}

export function updateHighQualityStreak(input: {
  previous: number;
  quality: number;
}): number {
  return input.quality >= 4 ? input.previous + 1 : 0;
}

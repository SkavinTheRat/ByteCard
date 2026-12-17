import { submitAnswer } from '@/db/repository';
import { applySelfRating } from '@/srs/selfAssessment';
import type { SessionHistoryState } from './sessionHistory';

export function persistSelfRating(
  state: SessionHistoryState,
): Promise<void> | null {
  const card = state.queue[state.index];
  const result = state.result;
  if (
    !card ||
    !result?.isCorrect ||
    state.selfRating === null ||
    state.currentPersisted
  ) {
    return null;
  }
  return submitAnswer({
    cardId: card.id,
    deckId: card.deckId,
    quality: applySelfRating({
      isCorrect: true,
      baseQuality: result.quality,
      rating: state.selfRating,
    }),
    isCorrect: true,
    elapsedMs: state.pendingElapsedMs,
    answerRaw: state.pendingAnswerRaw,
    grade: result,
    selfRating: state.selfRating,
  }).then(() => undefined);
}

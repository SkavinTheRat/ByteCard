import { getCardDef, type GradeResult, type RawAnswer } from '@/cards';
import type { Card } from '@/types';
import type { SelfRating } from '@/srs/selfAssessment';
import type { SingleOptionOrder } from '@/utils/singleOptions';
import type { SessionHistoryState } from './sessionHistory';

export type SessionSource = 'mode' | 'review-cycle';
export type SessionMode = 'learning' | 'consolidate';
export type SessionStartOptions = {
  source?: SessionSource;
  mode?: SessionMode;
  deckId?: string;
};

export type SessionState = SessionHistoryState & {
  submitting: boolean;
  doneCount: number;
  correctCount: number;
  unsavedCount: number;
  aiRequestCount: number;
  active: boolean;
  source: SessionSource;
  mode: SessionMode;
  deckId: string;
  start: (queue: Card[], options?: SessionStartOptions) => void;
  selectOption: (index: number) => void;
  setDraft: (draft: unknown) => void;
  setDraftText: (text: string) => void;
  setOptionOrder: (order: SingleOptionOrder) => void;
  submit: (raw: RawAnswer) => Promise<void>;
  setSelfRating: (rating: SelfRating) => void;
  previous: () => void;
  next: () => void;
  end: () => void;
  consumeAIRequest: () => boolean;
};

export const MAX_AI_REQUESTS = 30;

export function prepareSubmission(
  card: Card,
  raw: RawAnswer,
  elapsedMs: number,
): GradeResult | null {
  const definition = getCardDef(card.type);
  if (!definition) return null;
  return definition.grade({ card, raw, elapsedMs });
}

import type { GradeResult } from '@/cards';
import type { SelfRating } from '@/srs/selfAssessment';
import type { Card } from '@/types';
import type { SingleOptionOrder } from '@/utils/singleOptions';

export type CardSessionView = {
  cardId: string;
  draft: unknown;
  draftText: string;
  phase: 'answering' | 'revealed';
  result: GradeResult | null;
  selfRating: SelfRating | null;
  selfRatingPending: boolean;
  pendingElapsedMs: number;
  pendingAnswerRaw: string;
  optionOrder: SingleOptionOrder | null;
  persisted: boolean;
};

export type SessionViewFields = {
  startedAt: number;
  phase: 'answering' | 'revealed';
  draft: unknown;
  draftText: string;
  result: GradeResult | null;
  selfRating: SelfRating | null;
  selfRatingPending: boolean;
  pendingElapsedMs: number;
  pendingAnswerRaw: string;
  optionOrder: SingleOptionOrder | null;
  currentPersisted: boolean;
};

export type SessionHistoryState = SessionViewFields & {
  queue: Card[];
  index: number;
  maxIndex: number;
  views: CardSessionView[];
};

export function freshSessionView(): SessionViewFields {
  return {
    startedAt: Date.now(),
    phase: 'answering',
    draft: null,
    draftText: '',
    result: null,
    selfRating: null,
    selfRatingPending: false,
    pendingElapsedMs: 0,
    pendingAnswerRaw: '',
    optionOrder: null,
    currentPersisted: false,
  };
}

export function saveCurrentView(
  state: SessionHistoryState,
): CardSessionView[] {
  const card = state.queue[state.index];
  if (!card) {
    return state.views;
  }
  const views = state.views.slice();
  views[state.index] = {
    cardId: card.id,
    draft: Array.isArray(state.draft) ? [...state.draft] : state.draft,
    draftText: state.draftText,
    phase: state.phase,
    result: state.result,
    selfRating: state.selfRating,
    selfRatingPending: state.selfRatingPending,
    pendingElapsedMs: state.pendingElapsedMs,
    pendingAnswerRaw: state.pendingAnswerRaw,
    optionOrder: state.optionOrder,
    persisted: state.currentPersisted,
  };
  return views;
}

export function restoreSessionView(view: CardSessionView): SessionViewFields {
  return {
    startedAt: Date.now(),
    phase: view.phase,
    draft: Array.isArray(view.draft) ? [...view.draft] : view.draft,
    draftText: view.draftText,
    result: view.result,
    selfRating: view.selfRating,
    selfRatingPending: view.selfRatingPending,
    pendingElapsedMs: view.pendingElapsedMs,
    pendingAnswerRaw: view.pendingAnswerRaw,
    optionOrder: view.optionOrder,
    currentPersisted: view.persisted,
  };
}

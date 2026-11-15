import * as Haptics from 'expo-haptics';
import { create } from 'zustand';
import { getCardDef, type GradeResult, type RawAnswer } from '@/cards';
import { submitAnswer } from '@/db/repository';
import { applySelfRating, type SelfRating } from '@/srs/selfAssessment';
import type { Card } from '@/types';

export type SessionSource = 'mode' | 'review-cycle';
export type SessionMode = 'learning' | 'consolidate';

type SessionStartOptions = {
  source?: SessionSource;
  mode?: SessionMode;
  deckId?: string;
};

type SessionState = {
  queue: Card[];
  index: number;
  startedAt: number;
  phase: 'answering' | 'revealed';
  draft: unknown;
  draftText: string;
  result: GradeResult | null;
  selfRating: SelfRating | null;
  selfRatingPending: boolean;
  pendingElapsedMs: number;
  pendingAnswerRaw: string;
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
  submit: (raw: RawAnswer) => Promise<void>;
  setSelfRating: (rating: SelfRating) => Promise<void>;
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
  if (!definition) {
    return null;
  }
  return definition.grade({ card, raw, elapsedMs });
}

const initialSession = {
  queue: [] as Card[],
  index: 0,
  startedAt: Date.now(),
  phase: 'answering' as const,
  draft: null,
  draftText: '',
  result: null,
  selfRating: null as SelfRating | null,
  selfRatingPending: false,
  pendingElapsedMs: 0,
  pendingAnswerRaw: '',
  doneCount: 0,
  correctCount: 0,
  unsavedCount: 0,
  aiRequestCount: 0,
  active: false,
  source: 'mode' as SessionSource,
  mode: 'learning' as SessionMode,
  deckId: '',
};

export const useSessionStore = create<SessionState>((set, get) => ({
  ...initialSession,
  start: (queue, options) => {
    set({
      ...initialSession,
      queue,
      startedAt: Date.now(),
      active: queue.length > 0,
      source: options?.source ?? 'mode',
      mode: options?.mode ?? 'learning',
      deckId: options?.deckId ?? '',
    });
  },
  selectOption: (index) => set({ draft: [index] }),
  setDraft: (draft) =>
    set({
      draft,
      draftText: typeof draft === 'string' ? draft : get().draftText,
    }),
  setDraftText: (draftText) => set({ draftText, draft: draftText }),
  submit: async (raw) => {
    const state = get();
    const card = state.queue[state.index];
    if (!card || state.phase === 'revealed') {
      return;
    }
    const elapsedMs = Math.max(0, Date.now() - state.startedAt);
    const result = prepareSubmission(card, raw, elapsedMs);
    if (!result) {
      return;
    }
    await Haptics.impactAsync(
      result.isCorrect
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Medium,
    ).catch(() => undefined);

    if (result.isCorrect) {
      // 答对先展示解析，等用户自评后才落库（见 setSelfRating）。
      set({
        phase: 'revealed',
        result,
        selfRating: null,
        selfRatingPending: true,
        pendingElapsedMs: elapsedMs,
        pendingAnswerRaw: JSON.stringify(raw),
      });
      return;
    }

    set({
      phase: 'revealed',
      result,
      doneCount: state.doneCount + 1,
    });
    try {
      await submitAnswer({
        cardId: card.id,
        deckId: card.deckId,
        quality: result.quality,
        isCorrect: result.isCorrect,
        elapsedMs,
        answerRaw: JSON.stringify(raw),
        grade: result,
      });
    } catch (error: unknown) {
      console.warn('答题记录写入失败', error);
      set({ unsavedCount: get().unsavedCount + 1 });
    }
  },
  setSelfRating: async (rating) => {
    const state = get();
    const card = state.queue[state.index];
    const result = state.result;
    if (!card || !result || !state.selfRatingPending) {
      return;
    }
    const quality = applySelfRating({
      isCorrect: result.isCorrect,
      baseQuality: result.quality,
      rating,
    });
    set({
      selfRating: rating,
      selfRatingPending: false,
      doneCount: state.doneCount + 1,
      correctCount: state.correctCount + (result.isCorrect ? 1 : 0),
    });
    try {
      await submitAnswer({
        cardId: card.id,
        deckId: card.deckId,
        quality,
        isCorrect: result.isCorrect,
        elapsedMs: state.pendingElapsedMs,
        answerRaw: state.pendingAnswerRaw,
        grade: result,
        selfRating: rating,
      });
    } catch (error: unknown) {
      console.warn('答题记录写入失败', error);
      set({ unsavedCount: get().unsavedCount + 1 });
    }
  },
  next: () => {
    const state = get();
    if (state.selfRatingPending) {
      return;
    }
    const nextIndex = state.index + 1;
    if (nextIndex >= state.queue.length) {
      set({ index: state.queue.length, active: false });
      return;
    }
    set({
      index: nextIndex,
      startedAt: Date.now(),
      phase: 'answering',
      draft: null,
      draftText: '',
      result: null,
      selfRating: null,
      selfRatingPending: false,
      pendingElapsedMs: 0,
      pendingAnswerRaw: '',
    });
  },
  end: () => set({ index: get().queue.length, active: false }),
  consumeAIRequest: () => {
    const count = get().aiRequestCount;
    if (count >= MAX_AI_REQUESTS) {
      return false;
    }
    set({ aiRequestCount: count + 1 });
    return true;
  },
}));

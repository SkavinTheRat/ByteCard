import * as Haptics from 'expo-haptics';
import { create } from 'zustand';
import {
  MAX_AI_REQUESTS,
  prepareSubmission,
  type SessionMode,
  type SessionSource,
  type SessionState,
} from './sessionSubmission';
import { submitAnswer } from '@/db/repository';
import type { Card } from '@/types';
import {
  freshSessionView,
  restoreSessionView,
  saveCurrentView,
} from './sessionHistory';
import { persistSelfRating } from './sessionPersistence';

export type { SessionMode, SessionSource } from './sessionSubmission';

export { MAX_AI_REQUESTS, prepareSubmission } from './sessionSubmission';

const initialSession = {
  ...freshSessionView(),
  queue: [] as Card[],
  index: 0,
  maxIndex: 0,
  views: [],
  submitting: false,
  doneCount: 0,
  correctCount: 0,
  unsavedCount: 0,
  aiRequestCount: 0,
  active: false,
  source: 'mode' as SessionSource,
  mode: 'learning' as SessionMode,
  deckId: '',
};

export const useSessionStore = create<SessionState>((set, get) => {
  function flushSelfRating(): void {
    const submission = persistSelfRating(get());
    if (!submission) {
      return;
    }
    set({ currentPersisted: true });
    void submission.catch((error: unknown) => {
      console.warn('答题记录写入失败', error);
      set({ unsavedCount: get().unsavedCount + 1 });
    });
  }

  return {
    ...initialSession,
    start: (queue, options) => {
      flushSelfRating();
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
  setOptionOrder: (optionOrder) => set({ optionOrder }),
  submit: async (raw) => {
    const state = get();
    const card = state.queue[state.index];
    if (
      !card ||
      state.phase === 'revealed' ||
      state.submitting ||
      state.index < state.maxIndex
    ) {
      return;
    }
    set({ submitting: true });
    const elapsedMs = Math.max(0, Date.now() - state.startedAt);
    const result = prepareSubmission(card, raw, elapsedMs);
    if (!result) {
      set({ submitting: false });
      return;
    }
    await Haptics.impactAsync(
      result.isCorrect
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Medium,
    ).catch(() => undefined);

    if (result.isCorrect) {
      // 答对先展示解析，等用户自评；落库延迟到翻页/结束（见 flushSelfRating），
      // 这样翻页前可以反复改选自评，以最后一次为准。
      set({
        phase: 'revealed',
        result,
        selfRating: null,
        selfRatingPending: true,
        pendingElapsedMs: elapsedMs,
        pendingAnswerRaw: JSON.stringify(raw),
        currentPersisted: false,
        submitting: false,
      });
      return;
    }

    set({
      phase: 'revealed',
      result,
      pendingElapsedMs: elapsedMs,
      pendingAnswerRaw: JSON.stringify(raw),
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
    } finally {
      set({ currentPersisted: true, submitting: false });
    }
  },
  setSelfRating: (rating) => {
    const state = get();
    const card = state.queue[state.index];
    const result = state.result;
    // 只在「答对且已出解析」时接受自评；翻页前改选只更新本地状态。
    if (
      !card ||
      !result?.isCorrect ||
      state.phase !== 'revealed' ||
      state.currentPersisted ||
      state.index < state.maxIndex
    ) {
      return;
    }
    set({
      selfRating: rating,
      selfRatingPending: false,
      doneCount: state.selfRatingPending
        ? state.doneCount + 1
        : state.doneCount,
      correctCount: state.selfRatingPending
        ? state.correctCount + 1
        : state.correctCount,
    });
  },
  previous: () => {
    const state = get();
    if (state.index <= 0 || state.submitting || state.selfRatingPending) {
      return;
    }
    flushSelfRating();
    const current = get();
    const previousView = current.views[current.index - 1];
    if (!previousView) {
      return;
    }
    const views = saveCurrentView(current);
    set({
      ...restoreSessionView(previousView),
      index: current.index - 1,
      views,
    });
  },
  next: () => {
    const state = get();
    if (state.selfRatingPending || state.submitting) {
      return;
    }
    const nextIndex = state.index + 1;
    if (state.index < state.maxIndex) {
      const nextView = state.views[nextIndex];
      if (!nextView) {
        return;
      }
      const views = saveCurrentView(state);
      set({ ...restoreSessionView(nextView), index: nextIndex, views });
      return;
    }
    flushSelfRating();
    const views = saveCurrentView(get());
    if (nextIndex >= state.queue.length) {
      set({ index: state.queue.length, active: false, views });
      return;
    }
    set({
      ...freshSessionView(),
      index: nextIndex,
      maxIndex: nextIndex,
      views,
    });
  },
  end: () => {
    flushSelfRating();
    set({
      index: get().queue.length,
      active: false,
      maxIndex: 0,
      views: [],
      optionOrder: null,
    });
  },
    consumeAIRequest: () => {
      const count = get().aiRequestCount;
      if (count >= MAX_AI_REQUESTS) {
        return false;
      }
      set({ aiRequestCount: count + 1 });
      return true;
    },
  };
});

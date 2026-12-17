/// <reference types="jest" />

jest.mock('@/db/repository', () => ({ submitAnswer: jest.fn() }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));

import { submitAnswer } from '@/db/repository';
import { useSessionStore } from '@/store/sessionStore';
import type { Card } from '@/types';

const submitMock = jest.mocked(submitAnswer);

beforeEach(() => {
  useSessionStore.getState().start([]);
  submitMock.mockReset();
  submitMock.mockResolvedValue({
    nextDueAt: '2026-12-18T00:00:00.000Z',
    intervalDays: 1,
    ease: 2.5,
    status: 'review',
  });
});

function start(card: Card): void {
  useSessionStore.getState().start([card], { deckId: card.deckId });
}

function expectCounters(done: number, correct: number, remaining: number): void {
  const state = useSessionStore.getState();
  expect(state.doneCount).toBe(done);
  expect(state.correctCount).toBe(correct);
  expect(Math.max(state.queue.length - state.doneCount, 0)).toBe(remaining);
}

describe('四题型真实会话提交', () => {
  it('单选答错立即完成且只写一次日志', async () => {
    start({
      id: 'single', deckId: 'ds', type: 'single', question: '单选',
      options: ['对', '错'], answer: { index: 0 }, explain: '解析', tags: [], difficulty: 2,
    });
    await useSessionStore.getState().submit({ kind: 'index', value: 1 });
    expect(useSessionStore.getState().result?.isCorrect).toBe(false);
    expectCounters(1, 0, 0);
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  it('多选保持选项映射，答对等待自评后完成', async () => {
    start({
      id: 'multi', deckId: 'ds', type: 'multi', question: '多选',
      options: ['A', 'B', 'C'], answer: { indices: [0, 2] }, explain: '解析', tags: [], difficulty: 2,
    });
    useSessionStore.getState().setDraft([0, 2]);
    await useSessionStore.getState().submit({ kind: 'indices', value: [0, 2] });
    expect(useSessionStore.getState().result?.isCorrect).toBe(true);
    expect(useSessionStore.getState().selfRatingPending).toBe(true);
    expectCounters(0, 0, 1);
    useSessionStore.getState().setSelfRating('know');
    expectCounters(1, 1, 0);
    useSessionStore.getState().next();
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  it('多选错选与漏选由判分结果给出错误', async () => {
    start({
      id: 'multi-wrong', deckId: 'ds', type: 'multi', question: '多选错误',
      options: ['A', 'B', 'C'], answer: { indices: [0, 2] }, explain: '解析', tags: [], difficulty: 2,
    });
    await useSessionStore.getState().submit({ kind: 'indices', value: [0, 1] });
    expect(useSessionStore.getState().result?.isCorrect).toBe(false);
    expect(useSessionStore.getState().selfRatingPending).toBe(false);
    expectCounters(1, 0, 0);
  });

  it('填空接受等价写法并保留标准答案', async () => {
    start({
      id: 'fill', deckId: 'ds', type: 'fill', question: '复杂度',
      options: null, answer: { accept: ['O(log n)', 'O(logn)'] }, explain: '解析', tags: [], difficulty: 2,
    });
    await useSessionStore.getState().submit({ kind: 'text', value: ' O(logn) ' });
    expect(useSessionStore.getState().result?.isCorrect).toBe(true);
    expect(useSessionStore.getState().result?.correctText).toBe('O(log n)');
    useSessionStore.getState().setSelfRating('fuzzy');
    expectCounters(1, 1, 0);
  });

  it('判断题答对和答错走各自完成路径', async () => {
    start({
      id: 'judge', deckId: 'ds', type: 'judge', question: '判断',
      options: null, answer: { value: true }, explain: '解析', tags: [], difficulty: 2,
    });
    await useSessionStore.getState().submit({ kind: 'index', value: 1 });
    expect(useSessionStore.getState().result?.isCorrect).toBe(false);
    expectCounters(1, 0, 0);

    start({
      id: 'judge-correct', deckId: 'ds', type: 'judge', question: '判断正确',
      options: null, answer: { value: true }, explain: '解析', tags: [], difficulty: 2,
    });
    await useSessionStore.getState().submit({ kind: 'index', value: 0 });
    expect(useSessionStore.getState().result?.isCorrect).toBe(true);
    useSessionStore.getState().setSelfRating('know');
    expectCounters(1, 1, 0);
  });
});

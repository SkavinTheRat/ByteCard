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

function card(id: string): Card {
  return {
    id,
    deckId: 'ds',
    type: 'single',
    question: `问题 ${id}`,
    options: ['正确', '错误'],
    answer: { index: 0 },
    explain: '解析',
    tags: [],
    difficulty: 2,
  };
}

async function answer(index: number, correct: boolean): Promise<void> {
  useSessionStore.getState().setDraft([correct ? 0 : 1]);
  await useSessionStore.getState().submit({
    kind: 'index',
    value: correct ? 0 : 1,
  });
  if (correct) {
    useSessionStore.getState().setSelfRating('know');
  }
  expect(useSessionStore.getState().index).toBe(index);
}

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

describe('会话内回退', () => {
  it('连续回退与前进不重复写日志或增加完成数', async () => {
    const store = useSessionStore.getState();
    store.start([card('a'), card('b'), card('c')], { deckId: 'ds' });
    await answer(0, false);
    useSessionStore.getState().next();
    await answer(1, true);
    useSessionStore.getState().next();

    expect(useSessionStore.getState().doneCount).toBe(2);
    expect(submitMock).toHaveBeenCalledTimes(2);
    expect(useSessionStore.getState().index).toBe(2);

    useSessionStore.getState().previous();
    expect(useSessionStore.getState().index).toBe(1);
    expect(useSessionStore.getState().draft).toEqual([0]);
    expect(useSessionStore.getState().selfRating).toBe('know');
    useSessionStore.getState().previous();
    expect(useSessionStore.getState().index).toBe(0);
    expect(useSessionStore.getState().draft).toEqual([1]);

    useSessionStore.getState().next();
    useSessionStore.getState().next();
    expect(useSessionStore.getState().index).toBe(2);
    expect(useSessionStore.getState().phase).toBe('answering');
    expect(useSessionStore.getState().doneCount).toBe(2);
    expect(submitMock).toHaveBeenCalledTimes(2);

    await answer(2, false);
    expect(useSessionStore.getState().doneCount).toBe(3);
    expect(submitMock).toHaveBeenCalledTimes(3);
  });

  it('等待首次自评时禁止回退，已答题恢复后保持只读', async () => {
    const store = useSessionStore.getState();
    store.start([card('a'), card('b')], { deckId: 'ds' });
    await useSessionStore.getState().submit({ kind: 'index', value: 0 });
    useSessionStore.getState().previous();
    expect(useSessionStore.getState().index).toBe(0);

    useSessionStore.getState().setSelfRating('fuzzy');
    useSessionStore.getState().next();
    useSessionStore.getState().previous();
    const before = useSessionStore.getState().selfRating;
    useSessionStore.getState().setSelfRating('unknown');
    expect(useSessionStore.getState().selfRating).toBe(before);
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  it('恢复单选选项顺序，新会话清空历史', async () => {
    const order = {
      options: ['错误', '正确'],
      correctIndex: 1,
      originalIndices: [1, 0],
    };
    const store = useSessionStore.getState();
    store.start([card('a'), card('b')], { deckId: 'ds' });
    useSessionStore.getState().setOptionOrder(order);
    await answer(0, false);
    useSessionStore.getState().next();
    useSessionStore.getState().previous();
    expect(useSessionStore.getState().optionOrder).toEqual(order);

    useSessionStore.getState().start([card('new')], { deckId: 'ds' });
    expect(useSessionStore.getState().views).toEqual([]);
    expect(useSessionStore.getState().maxIndex).toBe(0);
    expect(useSessionStore.getState().optionOrder).toBeNull();
    expect(useSessionStore.getState().doneCount).toBe(0);
  });
});

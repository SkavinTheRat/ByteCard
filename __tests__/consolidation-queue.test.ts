/// <reference types="jest" />

import {
  buildConsolidationQueue,
  type ConsolidationQueueCard,
} from '@/srs/consolidationQueue';
import type { SingleCard } from '@/types';

function card(id: string): SingleCard {
  return {
    id,
    deckId: 'ds',
    type: 'single',
    question: `题目 ${id}`,
    options: ['A', 'B'],
    answer: { index: 0 },
    explain: '解析',
    tags: ['树'],
    difficulty: 2,
  };
}

function cq(
  id: string,
  overrides: Partial<ConsolidationQueueCard> = {},
): ConsolidationQueueCard {
  return { card: card(id), isDue: false, isUncertain: false, ...overrides };
}

function fixedRandom(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length]!;
    index += 1;
    return value;
  };
}

describe('buildConsolidationQueue', () => {
  it('固定 random() 时结果稳定，且同一会话无重复', () => {
    const cards = Array.from({ length: 12 }, (_, index) => cq(`c${index}`));
    const first = buildConsolidationQueue({
      cards,
      limit: 8,
      recentCardIds: [],
      random: fixedRandom([0.3, 0.7, 0.1, 0.9, 0.5]),
    });
    const second = buildConsolidationQueue({
      cards,
      limit: 8,
      recentCardIds: [],
      random: fixedRandom([0.3, 0.7, 0.1, 0.9, 0.5]),
    });
    expect(first.map((item) => item.id)).toEqual(second.map((item) => item.id));
    expect(new Set(first.map((item) => item.id)).size).toBe(first.length);
  });

  it('到期/薄弱卡进入优先池，且优先池最多占 60% 名额', () => {
    const cards = [
      ...Array.from({ length: 10 }, (_, index) =>
        cq(`due-${index}`, { isDue: true }),
      ),
      ...Array.from({ length: 10 }, (_, index) => cq(`other-${index}`)),
    ];
    const queue = buildConsolidationQueue({
      cards,
      limit: 10,
      recentCardIds: [],
      random: fixedRandom([0.42]),
    });
    const dueCount = queue.filter((item) => item.id.startsWith('due-')).length;
    expect(dueCount).toBe(6);
    expect(queue).toHaveLength(10);
  });

  it('到期卡不足时优先池不占满，剩余名额给普通已学卡', () => {
    const cards = [
      cq('due-1', { isDue: true }),
      ...Array.from({ length: 9 }, (_, index) => cq(`other-${index}`)),
    ];
    const queue = buildConsolidationQueue({
      cards,
      limit: 5,
      recentCardIds: [],
      random: fixedRandom([0.13]),
    });
    expect(queue.some((item) => item.id === 'due-1')).toBe(true);
    expect(queue).toHaveLength(5);
  });

  it('尽量排除最近两轮出现过的卡，候选不足时再放回', () => {
    const cards = [cq('a'), cq('b'), cq('c'), cq('d')];
    const queue = buildConsolidationQueue({
      cards,
      limit: 2,
      recentCardIds: ['a', 'b', 'c'],
      random: fixedRandom([0.25]),
    });
    expect(queue.some((item) => item.id === 'd')).toBe(true);
    expect(queue).toHaveLength(2);
  });

  it('候选充足时完全不取最近两轮出现过的卡', () => {
    const cards = [
      cq('old-1'),
      cq('old-2'),
      ...Array.from({ length: 8 }, (_, index) => cq(`fresh-${index}`)),
    ];
    const queue = buildConsolidationQueue({
      cards,
      limit: 5,
      recentCardIds: ['old-1', 'old-2'],
      random: fixedRandom([0.77]),
    });
    expect(queue.every((item) => item.id.startsWith('fresh-'))).toBe(true);
  });

  it('没有已学习卡或 limit 为 0 时返回空队列', () => {
    expect(
      buildConsolidationQueue({
        cards: [],
        limit: 10,
        recentCardIds: [],
        random: fixedRandom([0.5]),
      }),
    ).toEqual([]);
    expect(
      buildConsolidationQueue({
        cards: [cq('a')],
        limit: 0,
        recentCardIds: [],
        random: fixedRandom([0.5]),
      }),
    ).toEqual([]);
  });
});

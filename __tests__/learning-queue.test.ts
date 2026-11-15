/// <reference types="jest" />

import {
  buildLearningQueue,
  resolveTagOrder,
  type LearningQueueCard,
} from '@/srs/learningQueue';
import type { SingleCard } from '@/types';

let sortCounter = 0;

function card(id: string, tags: string[]): SingleCard {
  sortCounter += 1;
  return {
    id,
    deckId: 'ds',
    type: 'single',
    question: `题目 ${id}`,
    options: ['A', 'B'],
    answer: { index: 0 },
    explain: '解析',
    tags,
    difficulty: 2,
    sortOrder: sortCounter,
  };
}

function lq(
  id: string,
  tags: string[],
  overrides: Partial<LearningQueueCard> = {},
): LearningQueueCard {
  return {
    card: card(id, tags),
    isNew: false,
    isDue: true,
    isUncertain: false,
    lastQuality: 4,
    dueAt: '2026-11-14T00:00:00.000Z',
    mastered: false,
    ...overrides,
  };
}

function ids(items: LearningQueueCard[]): string[] {
  return items.map((item) => item.card.id);
}

describe('buildLearningQueue', () => {
  it('同标签卡连续出现，不同标签按人工顺序排列', () => {
    const queue = buildLearningQueue({
      cards: [lq('a1', ['树']), lq('a2', ['图']), lq('a3', ['树'])],
      tagOrder: ['树', '图'],
      newLimit: 10,
      reviewLimit: 10,
    });
    expect(ids(queue)).toEqual(['a1', 'a3', 'a2']);
  });

  it('多标签卡只归入 tagOrder 中最靠前的匹配标签，不重复出现', () => {
    const queue = buildLearningQueue({
      cards: [lq('x', ['图', '树']), lq('y', ['树'])],
      tagOrder: ['树', '图'],
      newLimit: 10,
      reviewLimit: 10,
    });
    expect(ids(queue)).toEqual(['x', 'y']);
    expect(ids(queue).filter((id) => id === 'x')).toHaveLength(1);
  });

  it('未配置的新标签按首次出现顺序追加，不覆盖人工顺序', () => {
    const order = resolveTagOrder({
      cardsTags: [['图'], ['树'], ['排序']],
      configured: ['树'],
    });
    expect(order).toEqual(['树', '图', '排序']);

    const queue = buildLearningQueue({
      cards: [lq('g', ['图']), lq('t', ['树'])],
      tagOrder: ['树'],
      newLimit: 10,
      reviewLimit: 10,
    });
    expect(ids(queue)).toEqual(['t', 'g']);
  });

  it('候选池同时包含新卡、到期卡和薄弱卡，排除未学未到期卡', () => {
    const queue = buildLearningQueue({
      cards: [
        lq('fresh', ['树'], { isNew: true, isDue: false }),
        lq('due', ['树']),
        lq('weak', ['树'], { isDue: false, isUncertain: true }),
        lq('stable', ['树'], { isDue: false }),
      ],
      tagOrder: ['树'],
      newLimit: 10,
      reviewLimit: 10,
    });
    expect(ids(queue).sort()).toEqual(['due', 'fresh', 'weak']);
  });

  it('没有任何标签的卡归入末尾的「其他」组', () => {
    const queue = buildLearningQueue({
      cards: [lq('tagged', ['树']), lq('untagged', [])],
      tagOrder: ['树'],
      newLimit: 10,
      reviewLimit: 10,
    });
    expect(ids(queue)).toEqual(['tagged', 'untagged']);
  });

  it('组内未掌握优先，再按 difficulty、sortOrder 升序', () => {
    const easy = lq('easy', ['树']);
    easy.card = { ...easy.card, difficulty: 1 };
    const hard = lq('hard', ['树']);
    hard.card = { ...hard.card, difficulty: 3 };
    const masteredCard = lq('mastered', ['树'], { mastered: true });
    masteredCard.card = { ...masteredCard.card, difficulty: 1 };
    const queue = buildLearningQueue({
      cards: [masteredCard, hard, easy],
      tagOrder: ['树'],
      newLimit: 10,
      reviewLimit: 10,
    });
    expect(ids(queue)).toEqual(['easy', 'hard', 'mastered']);
  });

  it('newLimit 与 reviewLimit 分别约束新卡与复习卡数量', () => {
    const queue = buildLearningQueue({
      cards: [
        lq('n1', ['树'], { isNew: true, isDue: false }),
        lq('n2', ['树'], { isNew: true, isDue: false }),
        lq('n3', ['树'], { isNew: true, isDue: false }),
        lq('r1', ['图']),
        lq('r2', ['图']),
        lq('r3', ['图']),
      ],
      tagOrder: ['树', '图'],
      newLimit: 1,
      reviewLimit: 2,
    });
    expect(ids(queue).sort()).toEqual(['n1', 'r1', 'r2']);
  });
});

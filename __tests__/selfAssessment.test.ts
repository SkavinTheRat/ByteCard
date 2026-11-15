/// <reference types="jest" />

import { fillDefinition } from '@/cards/types/fill/definition';
import { singleDefinition } from '@/cards/types/single/definition';
import { schedule } from '@/srs/sm2';
import {
  applySelfRating,
  updateHighQualityStreak,
} from '@/srs/selfAssessment';
import type { FillCard, SingleCard } from '@/types';

const singleCard: SingleCard = {
  id: 't-single',
  deckId: 'ds',
  type: 'single',
  question: '顺序表随机访问一个元素的时间复杂度是多少？',
  options: ['O(1)', 'O(logn)', 'O(n)', 'O(nlogn)'],
  answer: { index: 0 },
  explain: '顺序表按下标直接寻址，随机访问是常数时间。',
  tags: ['线性表'],
  difficulty: 1,
};

const fillCard: FillCard = {
  id: 't-fill',
  deckId: 'ds',
  type: 'fill',
  question: '二分查找有序表的时间复杂度是 O(___)。',
  options: null,
  answer: { accept: ['O(logn)'] },
  explain: '每次比较把搜索区间减半，因此是对数时间。',
  tags: ['查找'],
  difficulty: 1,
};

function gradeFastCorrectSingle() {
  return singleDefinition.grade({
    card: singleCard,
    raw: { kind: 'index', value: 0 },
    elapsedMs: 5_000,
  });
}

describe('applySelfRating', () => {
  it('答对 + 掌握：15 秒内保持 5，超过 15 秒保持 4，且仍判对', () => {
    const fast = gradeFastCorrectSingle();
    expect(fast.isCorrect).toBe(true);
    expect(fast.quality).toBe(5);
    expect(
      applySelfRating({
        isCorrect: fast.isCorrect,
        baseQuality: fast.quality,
        rating: 'know',
      }),
    ).toBe(5);

    const slow = singleDefinition.grade({
      card: singleCard,
      raw: { kind: 'index', value: 0 },
      elapsedMs: 20_000,
    });
    expect(slow.quality).toBe(4);
    expect(
      applySelfRating({
        isCorrect: slow.isCorrect,
        baseQuality: slow.quality,
        rating: 'know',
      }),
    ).toBe(4);
  });

  it('答对 + 模糊：quality 降为 3，但仍判对', () => {
    const grade = gradeFastCorrectSingle();
    const quality = applySelfRating({
      isCorrect: grade.isCorrect,
      baseQuality: grade.quality,
      rating: 'fuzzy',
    });
    expect(grade.isCorrect).toBe(true);
    expect(quality).toBe(3);
  });

  it('答对 + 不会：quality 降为 2，仍判对，SM-2 按 lapsed 排到次日', () => {
    const grade = gradeFastCorrectSingle();
    const quality = applySelfRating({
      isCorrect: grade.isCorrect,
      baseQuality: grade.quality,
      rating: 'unknown',
    });
    // “不会”不改写 isCorrect：正确率与错题本都看 is_correct，仍计为答对。
    expect(grade.isCorrect).toBe(true);
    expect(quality).toBe(2);

    const now = new Date('2026-11-15T08:00:00.000Z');
    const next = schedule(
      { ease: 2.5, intervalDays: 6, reps: 2, lapses: 0 },
      quality,
      now,
    );
    expect(next.status).toBe('lapsed');
    expect(next.intervalDays).toBe(1);
    expect(next.nextDueAt.getTime()).toBe(now.getTime() + 86_400_000);
  });

  it('完全答错：不做自评，保留题型的 0 分', () => {
    const grade = singleDefinition.grade({
      card: singleCard,
      raw: { kind: 'index', value: 2 },
      elapsedMs: 5_000,
    });
    expect(grade.isCorrect).toBe(false);
    expect(
      applySelfRating({
        isCorrect: grade.isCorrect,
        baseQuality: grade.quality,
        rating: null,
      }),
    ).toBe(0);
  });

  it('近似填空：不做自评，保留题型的 3 分', () => {
    const grade = fillDefinition.grade({
      card: fillCard,
      raw: { kind: 'text', value: 'O(logm)' },
      elapsedMs: 5_000,
    });
    expect(grade.isCorrect).toBe(false);
    expect(grade.matchedBy).toBe('near');
    expect(grade.quality).toBe(3);
    expect(
      applySelfRating({
        isCorrect: grade.isCorrect,
        baseQuality: grade.quality,
        rating: null,
      }),
    ).toBe(3);
  });

  it('答错时即使误传 rating 也不生效', () => {
    expect(
      applySelfRating({ isCorrect: false, baseQuality: 0, rating: 'know' }),
    ).toBe(0);
  });
});

describe('updateHighQualityStreak', () => {
  it('quality >= 4 时连续计数 +1', () => {
    expect(updateHighQualityStreak({ previous: 0, quality: 4 })).toBe(1);
    expect(updateHighQualityStreak({ previous: 2, quality: 5 })).toBe(3);
  });

  it('自评“模糊”（3）后连续高质量清零', () => {
    expect(updateHighQualityStreak({ previous: 5, quality: 3 })).toBe(0);
  });

  it('自评“不会”（2）后连续高质量清零', () => {
    expect(updateHighQualityStreak({ previous: 5, quality: 2 })).toBe(0);
  });

  it('答错（0）后连续高质量清零', () => {
    expect(updateHighQualityStreak({ previous: 3, quality: 0 })).toBe(0);
  });
});

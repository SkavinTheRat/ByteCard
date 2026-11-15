/// <reference types="jest" />

import {
  averageRetentionCurves,
  buildRetentionCurve,
  estimateRetention,
} from '@/srs/retention';

const DAY_MS = 86_400_000;
const now = new Date('2026-11-15T12:00:00.000Z');

function daysAgo(days: number): string {
  return new Date(now.getTime() - days * DAY_MS).toISOString();
}

describe('estimateRetention', () => {
  it('新卡（从未复习）不产生保持率', () => {
    expect(
      estimateRetention({
        now,
        lastReviewedAt: null,
        dueAt: now.toISOString(),
        intervalDays: 6,
        lastQuality: 5,
      }),
    ).toBeNull();
  });

  it('intervalDays <= 0 视为新卡，不产生保持率', () => {
    expect(
      estimateRetention({
        now,
        lastReviewedAt: daysAgo(1),
        dueAt: now.toISOString(),
        intervalDays: 0,
        lastQuality: 5,
      }),
    ).toBeNull();
    expect(
      buildRetentionCurve({
        now,
        lastReviewedAt: daysAgo(1),
        dueAt: now.toISOString(),
        intervalDays: 0,
        lastQuality: 5,
      }),
    ).toEqual([]);
  });

  it('到期日附近预计保持率接近 90%', () => {
    // SM-2 的到期日 = 上次复习 + intervalDays，模型在该点应回到目标保持率。
    const predicted = estimateRetention({
      now,
      lastReviewedAt: daysAgo(6),
      dueAt: now.toISOString(),
      intervalDays: 6,
      lastQuality: 5,
    });
    expect(predicted).not.toBeNull();
    expect(predicted).toBeCloseTo(0.9, 5);
  });

  it('q=2 的衰减速度快于 q=5', () => {
    const base = {
      now,
      lastReviewedAt: daysAgo(10),
      dueAt: now.toISOString(),
      intervalDays: 20,
    };
    const low = estimateRetention({ ...base, lastQuality: 2 });
    const high = estimateRetention({ ...base, lastQuality: 5 });
    expect(low).not.toBeNull();
    expect(high).not.toBeNull();
    expect(low as number).toBeLessThan(high as number);
  });

  it('结果不会超出 5%～100%', () => {
    const ancient = estimateRetention({
      now,
      lastReviewedAt: daysAgo(100_000),
      dueAt: now.toISOString(),
      intervalDays: 1,
      lastQuality: 0,
    });
    expect(ancient).toBe(0.05);

    const future = estimateRetention({
      now,
      lastReviewedAt: daysAgo(-3),
      dueAt: now.toISOString(),
      intervalDays: 30,
      lastQuality: 5,
    });
    expect(future).toBe(1);
  });
});

describe('buildRetentionCurve', () => {
  it('未来 14 天固定输出 15 个点，偏移从 0 到 14', () => {
    const points = buildRetentionCurve({
      now,
      lastReviewedAt: daysAgo(2),
      dueAt: daysAgo(-4),
      intervalDays: 6,
      lastQuality: 4,
    });
    expect(points).toHaveLength(15);
    expect(points.map((point) => point.dayOffset)).toEqual(
      Array.from({ length: 15 }, (_, index) => index),
    );
    expect(points[0]?.predicted).toBeCloseTo(
      estimateRetention({
        now,
        lastReviewedAt: daysAgo(2),
        dueAt: daysAgo(-4),
        intervalDays: 6,
        lastQuality: 4,
      }) as number,
      10,
    );
    // 单调递减：越往后保持率越低。
    for (let index = 1; index < points.length; index += 1) {
      expect(points[index]!.predicted).toBeLessThanOrEqual(
        points[index - 1]!.predicted,
      );
    }
  });
});

describe('averageRetentionCurves', () => {
  it('逐点对多张卡求均值', () => {
    const make = (value: number) =>
      Array.from({ length: 15 }, (_, offset) => ({
        dayOffset: offset,
        predicted: value,
      }));
    const averaged = averageRetentionCurves([make(0.8), make(1)]);
    expect(averaged).toHaveLength(15);
    expect(averaged[0]?.predicted).toBeCloseTo(0.9, 10);
  });

  it('没有已学习卡时返回空数组', () => {
    expect(averageRetentionCurves([])).toEqual([]);
  });
});

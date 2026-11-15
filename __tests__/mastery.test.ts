/// <reference types="jest" />

import { isMastered } from '@/srs/mastery';

describe('isMastered', () => {
  it('连续两次高质量且 interval >= 21 且上次 quality >= 4 时判定掌握', () => {
    expect(
      isMastered({ highQualityStreak: 2, intervalDays: 21, lastQuality: 4 }),
    ).toBe(true);
    expect(
      isMastered({ highQualityStreak: 5, intervalDays: 60, lastQuality: 5 }),
    ).toBe(true);
  });

  it('连续两次 q>=4 但 interval 仍小于 21 时不掌握', () => {
    expect(
      isMastered({ highQualityStreak: 2, intervalDays: 20, lastQuality: 5 }),
    ).toBe(false);
    expect(
      isMastered({ highQualityStreak: 2, intervalDays: 6, lastQuality: 4 }),
    ).toBe(false);
  });

  it('interval >= 21 但连续高质量不足 2 次时不掌握', () => {
    expect(
      isMastered({ highQualityStreak: 1, intervalDays: 30, lastQuality: 5 }),
    ).toBe(false);
    expect(
      isMastered({ highQualityStreak: 0, intervalDays: 30, lastQuality: 5 }),
    ).toBe(false);
  });

  it('最近一次自评“模糊”或“不会”拉低 quality 后不掌握', () => {
    expect(
      isMastered({ highQualityStreak: 3, intervalDays: 30, lastQuality: 3 }),
    ).toBe(false);
    expect(
      isMastered({ highQualityStreak: 0, intervalDays: 30, lastQuality: 2 }),
    ).toBe(false);
  });

  it('从未作答（lastQuality 为 null）不掌握', () => {
    expect(
      isMastered({ highQualityStreak: 3, intervalDays: 30, lastQuality: null }),
    ).toBe(false);
  });
});

/// <reference types="jest" />

import { buildMonthDays, buildWeekDays, countMonthStudyDays } from '@/utils/calendar';

const records = [
  { day: '2026-12-15', done: 3, correct: 2 },
  { day: '2026-11-30', done: 1, correct: 1 },
  { day: '2026-12-16', done: 0, correct: 0 },
];

describe('签到日历', () => {
  it('周视图从周一开始并使用本地日期标识今天', () => {
    const days = buildWeekDays(new Date(2026, 11, 17), records, new Date(2026, 11, 17));
    expect(days.map((day) => day.day)).toEqual([14, 15, 16, 17, 18, 19, 20]);
    expect(days[0]?.key).toBe('2026-12-14');
    expect(days[1]?.studied).toBe(true);
    expect(days[2]?.studied).toBe(false);
    expect(days[3]?.today).toBe(true);
    expect(days[4]?.future).toBe(true);
  });

  it('月视图保留跨月学习记录并生成完整六周', () => {
    const month = new Date(2026, 11, 1);
    const days = buildMonthDays(month, records, new Date(2026, 11, 17));
    expect(days).toHaveLength(42);
    expect(days[0]?.key).toBe('2026-11-30');
    expect(days[0]?.studied).toBe(true);
    expect(days[0]?.currentMonth).toBe(false);
    expect(countMonthStudyDays(month, records)).toBe(1);
  });
});

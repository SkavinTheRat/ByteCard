/// <reference types="jest" />

import {
  computeReviewCycleStatus,
  normalizeCycleDays,
} from '@/srs/reviewCycle';

const TODAY = '2026-11-15';

describe('normalizeCycleDays', () => {
  it('只接受 3 或 4，其他值回落到 4', () => {
    expect(normalizeCycleDays('3')).toBe(3);
    expect(normalizeCycleDays('4')).toBe(4);
    expect(normalizeCycleDays('7')).toBe(4);
    expect(normalizeCycleDays(null)).toBe(4);
  });
});

describe('computeReviewCycleStatus', () => {
  it('周期 4 天时，今天之前攒满 3 个学习日则提示', () => {
    const status = computeReviewCycleStatus({
      studyDays: ['2026-11-10', '2026-11-12', '2026-11-14'],
      anchorDay: '',
      todayKey: TODAY,
      cycleDays: 4,
    });
    expect(status.completedStudyDays).toBe(3);
    expect(status.shouldPrompt).toBe(true);
    expect(status.isDueToday).toBe(true);
  });

  it('第 3 个学习日刚结束的当天不提前弹提示', () => {
    const status = computeReviewCycleStatus({
      studyDays: ['2026-11-10', '2026-11-12', '2026-11-14'],
      anchorDay: '',
      todayKey: '2026-11-14',
      cycleDays: 4,
    });
    expect(status.completedStudyDays).toBe(2);
    expect(status.shouldPrompt).toBe(false);
  });

  it('周期 3 天时，今天之前攒满 2 个学习日即提示', () => {
    const status = computeReviewCycleStatus({
      studyDays: ['2026-11-12', '2026-11-14'],
      anchorDay: '',
      todayKey: TODAY,
      cycleDays: 3,
    });
    expect(status.shouldPrompt).toBe(true);
  });

  it('同一自然日学多轮只计 1 个学习日', () => {
    const status = computeReviewCycleStatus({
      studyDays: ['2026-11-10', '2026-11-10', '2026-11-10'],
      anchorDay: '',
      todayKey: TODAY,
      cycleDays: 4,
    });
    expect(status.completedStudyDays).toBe(1);
    expect(status.shouldPrompt).toBe(false);
  });

  it('完成周期复习（写入 anchor）后，下一周期从头计数', () => {
    const status = computeReviewCycleStatus({
      studyDays: ['2026-11-10', '2026-11-12', '2026-11-14'],
      anchorDay: '2026-11-14',
      todayKey: TODAY,
      cycleDays: 4,
    });
    expect(status.completedStudyDays).toBe(0);
    expect(status.shouldPrompt).toBe(false);

    const later = computeReviewCycleStatus({
      studyDays: ['2026-11-10', '2026-11-12', '2026-11-14', '2026-11-16'],
      anchorDay: '2026-11-14',
      todayKey: '2026-11-17',
      cycleDays: 4,
    });
    expect(later.completedStudyDays).toBe(1);
  });

  it('anchor 为空时统计全部历史学习日', () => {
    const status = computeReviewCycleStatus({
      studyDays: ['2026-01-01', '2026-06-01', '2026-11-01'],
      anchorDay: '',
      todayKey: TODAY,
      cycleDays: 4,
    });
    expect(status.completedStudyDays).toBe(3);
    expect(status.shouldPrompt).toBe(true);
  });

  it('待提示状态跨天保持，不依赖当天是否有学习', () => {
    const prompted = computeReviewCycleStatus({
      studyDays: ['2026-11-10', '2026-11-12', '2026-11-14'],
      anchorDay: '',
      todayKey: '2026-11-18',
      cycleDays: 4,
    });
    expect(prompted.shouldPrompt).toBe(true);
    expect(prompted.isDueToday).toBe(true);
  });
});

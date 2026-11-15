/// <reference types="jest" />

import {
  summarizeDeckProgress,
  type DeckProgressRow,
} from '@/srs/progress';

const DAY_MS = 86_400_000;
const now = new Date('2026-11-15T12:00:00.000Z');
const past = new Date(now.getTime() - DAY_MS).toISOString();
const future = new Date(now.getTime() + 7 * DAY_MS).toISOString();

function row(overrides: Partial<DeckProgressRow>): DeckProgressRow {
  return {
    cardId: overrides.cardId ?? Math.random().toString(36).slice(2),
    type: 'single',
    source: 'seed',
    verifiedAt: null,
    deckEnabled: true,
    status: 'new',
    dueAt: past,
    intervalDays: 0,
    lastQuality: null,
    highQualityStreak: 0,
    hasLogs: false,
    ...overrides,
  };
}

const allSupported = () => true;

function summarize(rows: DeckProgressRow[]) {
  return summarizeDeckProgress({
    deckId: 'ds',
    rows,
    now,
    isSupportedType: allSupported,
  });
}

describe('summarizeDeckProgress', () => {
  it('已学习、待学习、已掌握互不重复计数，learned + newCards = total', () => {
    const progress = summarize([
      row({ cardId: 'new-1' }),
      row({ cardId: 'new-2' }),
      row({
        cardId: 'learning',
        status: 'review',
        intervalDays: 6,
        lastQuality: 5,
        highQualityStreak: 1,
        hasLogs: true,
        dueAt: future,
      }),
      row({
        cardId: 'mastered',
        status: 'review',
        intervalDays: 21,
        lastQuality: 4,
        highQualityStreak: 2,
        hasLogs: true,
        dueAt: future,
      }),
    ]);
    expect(progress.total).toBe(4);
    expect(progress.learned).toBe(2);
    expect(progress.newCards).toBe(2);
    expect(progress.mastered).toBe(1);
    expect(progress.learned + progress.newCards).toBe(progress.total);
    expect(progress.mastered).toBeLessThanOrEqual(progress.learned);
  });

  it('status 为 new 但有作答流水的卡算已学习', () => {
    const progress = summarize([
      row({ cardId: 'reset', status: 'new', hasLogs: true }),
    ]);
    expect(progress.learned).toBe(1);
    expect(progress.newCards).toBe(0);
  });

  it('已掌握要求 interval >= 21：差一天也不算', () => {
    const almost = summarize([
      row({
        cardId: 'almost',
        status: 'review',
        intervalDays: 20,
        lastQuality: 5,
        highQualityStreak: 2,
        hasLogs: true,
      }),
    ]);
    expect(almost.mastered).toBe(0);
    const enough = summarize([
      row({
        cardId: 'enough',
        status: 'review',
        intervalDays: 21,
        lastQuality: 5,
        highQualityStreak: 2,
        hasLogs: true,
      }),
    ]);
    expect(enough.mastered).toBe(1);
  });

  it('待复习只统计已学习且 due_at 到期的卡', () => {
    const progress = summarize([
      row({ cardId: 'new-due', dueAt: past }),
      row({
        cardId: 'learned-due',
        status: 'review',
        intervalDays: 6,
        lastQuality: 4,
        hasLogs: true,
        dueAt: past,
      }),
      row({
        cardId: 'learned-future',
        status: 'review',
        intervalDays: 6,
        lastQuality: 4,
        hasLogs: true,
        dueAt: future,
      }),
    ]);
    expect(progress.due).toBe(1);
  });

  it('关闭学科后不计入当前进度', () => {
    const progress = summarize([
      row({ cardId: 'disabled', deckEnabled: false, status: 'review', hasLogs: true }),
    ]);
    expect(progress.total).toBe(0);
    expect(progress.learned).toBe(0);
    expect(progress.learningPercent).toBe(0);
    expect(progress.masteryPercent).toBe(0);
  });

  it('未确认 AI 卡不计入总卡数，已确认的计入', () => {
    const progress = summarize([
      row({ cardId: 'ai-pending', source: 'ai', verifiedAt: null }),
      row({ cardId: 'ai-ok', source: 'ai', verifiedAt: past }),
    ]);
    expect(progress.total).toBe(1);
  });

  it('未注册题型不计入总卡数', () => {
    const progress = summarizeDeckProgress({
      deckId: 'ds',
      rows: [row({ cardId: 'ok', type: 'single' }), row({ cardId: 'new-type', type: 'image' })],
      now,
      isSupportedType: (type) => type === 'single',
    });
    expect(progress.total).toBe(1);
  });

  it('空学科返回全零且百分比为 0', () => {
    const progress = summarize([]);
    expect(progress).toMatchObject({
      total: 0,
      learned: 0,
      mastered: 0,
      newCards: 0,
      due: 0,
      learningPercent: 0,
      masteryPercent: 0,
    });
  });

  it('百分比按 total 归一', () => {
    const progress = summarize([
      row({ cardId: 'a', status: 'review', intervalDays: 30, lastQuality: 5, highQualityStreak: 3, hasLogs: true, dueAt: future }),
      row({ cardId: 'b' }),
      row({ cardId: 'c' }),
      row({ cardId: 'd' }),
    ]);
    expect(progress.learningPercent).toBeCloseTo(0.25, 10);
    expect(progress.masteryPercent).toBeCloseTo(0.25, 10);
  });
});

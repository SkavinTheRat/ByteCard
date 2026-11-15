import { isSupportedType } from '@/cards';
import {
  buildLearningQueue,
  type LearningQueueCard,
} from '@/srs/learningQueue';
import { buildConsolidationQueue } from '@/srs/consolidationQueue';
import { isMastered } from '@/srs/mastery';
import type { Card } from '@/types';
import { parseLearningTagOrder } from '@/utils/settings';
import { getDatabase } from './database';
import { mapCard, type CardRow } from './mappers';
import { getSetting } from './settingsRepository';

type SessionCardRow = CardRow & {
  status: string;
  due_at: string;
  interval_days: number;
  last_quality: number | null;
  high_quality_streak: number;
};

async function readLimits(): Promise<{ newLimit: number; reviewLimit: number }> {
  const [newValue, reviewValue] = await Promise.all([
    getSetting('daily_new_limit'),
    getSetting('daily_review_limit'),
  ]);
  return {
    newLimit: Number(newValue ?? 15),
    reviewLimit: Number(reviewValue ?? 80),
  };
}

async function readTagOrder(deckId: string): Promise<string[]> {
  const raw = await getSetting('learning_tag_order');
  return parseLearningTagOrder(raw)[deckId] ?? [];
}

async function loadUncertainCardIds(deckId: string): Promise<Set<string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ card_id: string }>(
    `SELECT l.card_id
     FROM review_logs l
     JOIN cards c ON c.id = l.card_id
     WHERE c.deck_id = ?
       AND l.id = (SELECT MAX(id) FROM review_logs WHERE card_id = l.card_id)
       AND l.self_rating IN ('fuzzy', 'unknown')
       AND l.is_correct = 1`,
    deckId,
  );
  return new Set(rows.map((row) => row.card_id));
}

async function loadSessionCards(deckId: string): Promise<LearningQueueCard[]> {
  const db = await getDatabase();
  const [rows, uncertainIds] = await Promise.all([
    db.getAllAsync<SessionCardRow>(
      `SELECT c.id, c.deck_id, c.type, c.question, c.code, c.options,
              c.answer, c.payload, c.explain, c.tags, c.difficulty,
              c.source, c.verified_at, c.sort_order,
              s.status, s.due_at, s.interval_days, s.last_quality,
              s.high_quality_streak
       FROM cards c
       JOIN decks d ON d.id = c.deck_id
       JOIN review_states s ON s.card_id = c.id
       WHERE c.deck_id = ? AND d.enabled = 1
         AND (c.source = 'seed' OR c.verified_at IS NOT NULL)
       ORDER BY c.sort_order ASC`,
      deckId,
    ),
    loadUncertainCardIds(deckId),
  ]);
  const nowIso = new Date().toISOString();
  return rows
    .filter((row) => isSupportedType(row.type))
    .map((row) => {
      const card = mapCard(row);
      const isNew = row.status === 'new';
      return {
        card,
        isNew,
        isDue: !isNew && row.due_at <= nowIso,
        isUncertain: uncertainIds.has(row.id),
        lastQuality: row.last_quality,
        dueAt: row.due_at,
        mastered: isMastered({
          highQualityStreak: row.high_quality_streak,
          intervalDays: row.interval_days,
          lastQuality: row.last_quality,
        }),
      };
    });
}

export async function buildSessionQueue(input: {
  mode: 'learning' | 'consolidate';
  deckId: string;
  recentCardIds?: string[];
  random?: () => number;
}): Promise<Card[]> {
  const [limits, cards] = await Promise.all([
    readLimits(),
    loadSessionCards(input.deckId),
  ]);
  if (input.mode === 'learning') {
    const tagOrder = await readTagOrder(input.deckId);
    return buildLearningQueue({
      cards,
      tagOrder,
      newLimit: limits.newLimit,
      reviewLimit: limits.reviewLimit,
    }).map((item) => item.card);
  }
  return buildConsolidationQueue({
    cards: cards
      .filter((item) => !item.isNew)
      .map((item) => ({
        card: item.card,
        isDue: item.isDue,
        isUncertain: item.isUncertain,
      })),
    limit: limits.reviewLimit,
    recentCardIds: input.recentCardIds ?? [],
    random: input.random ?? Math.random,
  });
}

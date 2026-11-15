import type { Card, Deck } from '@/types';
import { isSupportedType } from '@/cards';
import { initializeDatabase } from './migrate';
import { getDatabase } from './database';
import { mapCard, mapDeck, type CardRow, type DeckRow } from './mappers';
import { todayKey } from '@/utils/date';
import { getReviewCycleStatus, type ReviewCycleStatus } from '@/srs/reviewCycle';
import { getDeckLearningProgress } from './progressRepository';
import { getSetting } from './settingsRepository';

export {
  advanceAllDueByOneDay,
  buildTodayQueue,
  getNextDueSummary,
  getQueueCounts,
  interleaveByDeck,
} from './queueRepository';
export {
  getDailySeries,
  getDeckAccuracy,
  getDeckTagAccuracy,
  getStatsOverview,
  getStreak,
  getUncertainCards,
  getUnsupportedCardCount,
  getWrongCard,
  getWrongCards,
  requeueWrongCard,
} from './statsRepository';
export type {
  DeckAccuracy,
  StatsOverview,
  UncertainCardItem,
  WrongCardItem,
} from './statsRepository';
export {
  getAllDeckLearningProgress,
  getDeckLearningProgress,
  getRetentionStates,
  listStudyDays,
} from './progressRepository';
export type { RetentionState } from './progressRepository';
export type { DeckLearningProgress } from '@/srs/progress';
export {
  clearAICache,
  clearAICards,
  deleteAICards,
  getAICache,
  getAICardStats,
  getAIGenerationUsage,
  getAIExportCards,
  getExistingQuestions,
  insertVerifiedAICard,
  listAICards,
  recordAIGeneration,
  saveAICache,
  type AICardSummary,
} from './aiRepository';
export {
  getActiveDeckId,
  getLibrarySummary,
  getRecentConsolidateSessions,
  getSetting,
  recordConsolidateSession,
  resetProgress,
  setSetting,
} from './settingsRepository';
export { submitAnswer } from './reviewRepository';
export { buildSessionQueue } from './sessionQueueRepository';
export {
  completeReviewCycle,
  getReviewCycleStatus,
} from '@/srs/reviewCycle';
export type { ReviewCycleStatus } from '@/srs/reviewCycle';

const CARD_SELECT = `
  SELECT c.id, c.deck_id, c.type, c.question, c.code, c.options,
         c.answer, c.payload, c.explain, c.tags, c.difficulty,
         c.source, c.verified_at, c.sort_order
  FROM cards c`;

export async function initDatabase(): Promise<void> {
  await initializeDatabase();
}
export async function listDecks(): Promise<Deck[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<DeckRow>(
    'SELECT * FROM decks ORDER BY sort_order ASC',
  );
  return rows.map(mapDeck);
}

export async function getDeckProgress(
  deckId: string,
): Promise<{ total: number; learned: number; due: number }> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const row = await db.getFirstAsync<{
    total: number;
    learned: number;
    due: number;
  }>(
    `SELECT COUNT(c.id) AS total,
            SUM(CASE WHEN s.status <> 'new' THEN 1 ELSE 0 END) AS learned,
            SUM(CASE WHEN s.due_at <= ? AND s.status <> 'new' THEN 1 ELSE 0 END) AS due
     FROM cards c JOIN review_states s ON s.card_id = c.id
     WHERE c.deck_id = ?`,
    now,
    deckId,
  );
  return {
    total: row?.total ?? 0,
    learned: row?.learned ?? 0,
    due: row?.due ?? 0,
  };
}

export async function listCardsByDeck(deckId: string): Promise<Card[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<CardRow>(
    `${CARD_SELECT} WHERE c.deck_id = ? ORDER BY c.sort_order ASC`,
    deckId,
  );
  return rows.map(mapCard).filter((card) => isSupportedType(card.type));
}

export type TodayDashboard = {
  deckId: string;
  doneToday: number;
  targetToday: number;
  learned: number;
  mastered: number;
  newCards: number;
  due: number;
  total: number;
  reviewPrompt: ReviewCycleStatus;
};

export async function getTodayStats(deckId: string): Promise<TodayDashboard> {
  const db = await getDatabase();
  const [progress, reviewPrompt] = await Promise.all([
    getDeckLearningProgress(deckId),
    getReviewCycleStatus(),
  ]);
  const doneRow = await db.getFirstAsync<{ done: number }>(
    `SELECT COUNT(DISTINCT l.card_id) AS done
     FROM review_logs l
     JOIN cards c ON c.id = l.card_id
     WHERE l.day = ? AND c.deck_id = ?`,
    todayKey(),
    deckId,
  );
  const newLimit = Number((await getSetting('daily_new_limit')) ?? 15);
  const reviewLimit = Number((await getSetting('daily_review_limit')) ?? 80);
  const doneToday = doneRow?.done ?? 0;
  const remaining =
    Math.min(progress.due, reviewLimit) + Math.min(progress.newCards, newLimit);
  return {
    deckId,
    doneToday,
    targetToday: doneToday + remaining,
    learned: progress.learned,
    mastered: progress.mastered,
    newCards: progress.newCards,
    due: progress.due,
    total: progress.total,
    reviewPrompt,
  };
}

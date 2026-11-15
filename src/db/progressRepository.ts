import { isSupportedType } from '@/cards';
import {
  summarizeDeckProgress,
  type DeckLearningProgress,
  type DeckProgressRow,
} from '@/srs/progress';
import { getDatabase } from './database';

type ProgressRow = {
  deck_id: string;
  card_id: string;
  type: string;
  source: string;
  verified_at: string | null;
  deck_enabled: number;
  status: string;
  due_at: string;
  interval_days: number;
  last_quality: number | null;
  high_quality_streak: number;
  has_logs: number;
};

// 一条查询取回进度所需的全部行，过滤与掌握判定都在内存完成，避免 N+1。
const PROGRESS_SELECT = `
  SELECT c.deck_id, c.id AS card_id, c.type, c.source, c.verified_at,
         d.enabled AS deck_enabled,
         s.status, s.due_at, s.interval_days, s.last_quality,
         s.high_quality_streak,
         EXISTS(SELECT 1 FROM review_logs l WHERE l.card_id = c.id) AS has_logs
  FROM cards c
  JOIN decks d ON d.id = c.deck_id
  JOIN review_states s ON s.card_id = c.id`;

function mapProgressRow(row: ProgressRow): DeckProgressRow {
  return {
    cardId: row.card_id,
    type: row.type,
    source: row.source,
    verifiedAt: row.verified_at,
    deckEnabled: row.deck_enabled === 1,
    status: row.status,
    dueAt: row.due_at,
    intervalDays: row.interval_days,
    lastQuality: row.last_quality,
    highQualityStreak: row.high_quality_streak,
    hasLogs: row.has_logs === 1,
  };
}

export async function getDeckLearningProgress(
  deckId: string,
): Promise<DeckLearningProgress> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ProgressRow>(
    `${PROGRESS_SELECT} WHERE c.deck_id = ?`,
    deckId,
  );
  return summarizeDeckProgress({
    deckId,
    rows: rows.map(mapProgressRow),
    now: new Date(),
    isSupportedType,
  });
}

export async function getAllDeckLearningProgress(): Promise<
  DeckLearningProgress[]
> {
  const db = await getDatabase();
  const decks = await db.getAllAsync<{ id: string; enabled: number }>(
    'SELECT id, enabled FROM decks ORDER BY sort_order ASC',
  );
  const rows = await db.getAllAsync<ProgressRow>(PROGRESS_SELECT);
  const rowsByDeck = new Map<string, DeckProgressRow[]>();
  for (const row of rows) {
    const list = rowsByDeck.get(row.deck_id) ?? [];
    list.push(mapProgressRow(row));
    rowsByDeck.set(row.deck_id, list);
  }
  const now = new Date();
  return decks
    .filter((deck) => deck.enabled === 1)
    .map((deck) =>
      summarizeDeckProgress({
        deckId: deck.id,
        rows: rowsByDeck.get(deck.id) ?? [],
        now,
        isSupportedType,
      }),
    );
}

export type RetentionState = {
  cardId: string;
  lastReviewedAt: string | null;
  dueAt: string;
  intervalDays: number;
  lastQuality: number | null;
};

export async function getRetentionStates(
  deckId: string,
): Promise<RetentionState[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    card_id: string;
    type: string;
    last_reviewed_at: string | null;
    due_at: string;
    interval_days: number;
    last_quality: number | null;
  }>(
    `SELECT c.id AS card_id, c.type,
            s.last_reviewed_at, s.due_at, s.interval_days, s.last_quality
     FROM cards c
     JOIN decks d ON d.id = c.deck_id
     JOIN review_states s ON s.card_id = c.id
     WHERE c.deck_id = ? AND d.enabled = 1
       AND (c.source = 'seed' OR c.verified_at IS NOT NULL)`,
    deckId,
  );
  return rows
    .filter((row) => isSupportedType(row.type))
    .map((row) => ({
      cardId: row.card_id,
      lastReviewedAt: row.last_reviewed_at,
      dueAt: row.due_at,
      intervalDays: row.interval_days,
      lastQuality: row.last_quality,
    }));
}

export async function listStudyDays(): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ day: string }>(
    'SELECT DISTINCT day FROM review_logs ORDER BY day ASC',
  );
  return rows.map((row) => row.day);
}

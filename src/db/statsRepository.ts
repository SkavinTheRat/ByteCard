import type { Card, DailyStat } from '@/types';
import { isSupportedType } from '@/cards';
import type { SelfRating } from '@/srs/selfAssessment';
import type { CardRow } from './mappers';
import { mapCard } from './mappers';
import { getDatabase } from './database';

const CARD_COLUMNS = `
  c.id, c.deck_id, c.type, c.question, c.code, c.options,
  c.answer, c.payload, c.explain, c.tags, c.difficulty,
  c.source, c.verified_at, c.sort_order`;

export type StatsOverview = {
  streak: number;
  total: number;
  accuracy: number;
  hasData: boolean;
};

export type DeckAccuracy = {
  deckId: string;
  name: string;
  code: string;
  accent: string;
  accuracy: number;
  done: number;
};

export type WrongCardItem = {
  card: Card;
  lapses: number;
  lastWrongAt: string | null;
};

export async function getStreak(): Promise<number> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ day: string }>(
    'SELECT DISTINCT day FROM review_logs ORDER BY day DESC',
  );
  if (rows.length === 0) {
    return 0;
  }
  const days = new Set(rows.map((row) => row.day));
  const cursor = new Date();
  let streak = 0;
  while (true) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, '0');
    const day = String(cursor.getDate()).padStart(2, '0');
    const key = `${year}-${month}-${day}`;
    if (!days.has(key)) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export async function getStatsOverview(): Promise<StatsOverview> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number; correct: number }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(is_correct), 0) AS correct
     FROM review_logs`,
  );
  const total = row?.total ?? 0;
  return {
    streak: await getStreak(),
    total,
    accuracy: total > 0 ? (row?.correct ?? 0) / total : 0,
    hasData: total > 0,
  };
}

export async function getDailySeries(days: 7 | 30 | 35): Promise<DailyStat[]> {
  const db = await getDatabase();
  return db.getAllAsync<DailyStat>(
    `SELECT day, COUNT(*) AS done, COALESCE(SUM(is_correct), 0) AS correct
     FROM review_logs
     GROUP BY day ORDER BY day DESC LIMIT ?`,
    days,
  );
}

export async function getDeckAccuracy(): Promise<DeckAccuracy[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    deck_id: string;
    name: string;
    code: string;
    accent: string;
    done: number;
    correct: number;
  }>(
    `SELECT d.id AS deck_id, d.name, d.code, d.accent,
            COUNT(l.id) AS done, COALESCE(SUM(l.is_correct), 0) AS correct
     FROM decks d
     JOIN cards c ON c.deck_id = d.id
     JOIN review_logs l ON l.card_id = c.id
     GROUP BY d.id
     ORDER BY (CAST(SUM(l.is_correct) AS REAL) / COUNT(l.id)) ASC`,
  );
  return rows.map((row) => ({
    deckId: row.deck_id,
    name: row.name,
    code: row.code,
    accent: row.accent,
    accuracy: row.done > 0 ? row.correct / row.done : 0,
    done: row.done,
  }));
}

export async function getDeckTagAccuracy(deckId: string): Promise<
  Array<{ tag: string; done: number; correct: number }>
> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ tags: string; done: number; correct: number }>(
    `SELECT c.tags, COUNT(l.id) AS done, COALESCE(SUM(l.is_correct), 0) AS correct
     FROM cards c
     JOIN review_logs l ON l.card_id = c.id
     WHERE c.deck_id = ?
     GROUP BY c.id`,
    deckId,
  );
  const result = new Map<string, { tag: string; done: number; correct: number }>();
  for (const row of rows) {
    let tags: string[] = [];
    try {
      const parsed: unknown = JSON.parse(row.tags);
      if (Array.isArray(parsed)) {
        tags = parsed.filter((tag): tag is string => typeof tag === 'string');
      }
    } catch {
      // 坏标签不参与薄弱知识点计算。
    }
    for (const tag of tags) {
      const current = result.get(tag) ?? { tag, done: 0, correct: 0 };
      current.done += row.done;
      current.correct += row.correct;
      result.set(tag, current);
    }
  }
  return [...result.values()];
}

type WrongRow = CardRow & {
  lapses: number;
  last_wrong_at: string | null;
};

function mapWrong(row: WrongRow): WrongCardItem {
  return {
    card: mapCard(row),
    lapses: row.lapses,
    lastWrongAt: row.last_wrong_at,
  };
}

// 错题本只认真实答错（is_correct = 0）；lapses 保留 SM-2 语义，不进错题本判据。
const HAS_WRONG_LOG =
  'EXISTS (SELECT 1 FROM review_logs w WHERE w.card_id = c.id AND w.is_correct = 0)';

export async function getWrongCards(limit: number): Promise<WrongCardItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<WrongRow>(
    `SELECT ${CARD_COLUMNS}, s.lapses,
            MAX(CASE WHEN l.is_correct = 0 THEN l.answered_at END) AS last_wrong_at
     FROM review_states s
     JOIN cards c ON c.id = s.card_id
     JOIN decks d ON d.id = c.deck_id
     LEFT JOIN review_logs l ON l.card_id = c.id
     WHERE ${HAS_WRONG_LOG} AND d.enabled = 1
     GROUP BY c.id
     ORDER BY last_wrong_at DESC
     LIMIT ?`,
    limit,
  );
  return rows.map(mapWrong).filter((item) => isSupportedType(item.card.type));
}

export async function getWrongCard(id: string): Promise<WrongCardItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<WrongRow>(
    `SELECT ${CARD_COLUMNS}, s.lapses,
            MAX(CASE WHEN l.is_correct = 0 THEN l.answered_at END) AS last_wrong_at
     FROM review_states s
     JOIN cards c ON c.id = s.card_id
     LEFT JOIN review_logs l ON l.card_id = c.id
     WHERE s.card_id = ? AND ${HAS_WRONG_LOG}
     GROUP BY c.id`,
    id,
  );
  return row ? mapWrong(row) : null;
}

export type UncertainCardItem = {
  card: Card;
  selfRating: SelfRating;
  lastReviewedAt: string;
};

type UncertainRow = CardRow & {
  self_rating: SelfRating;
  last_reviewed_at: string;
};

function mapUncertain(row: UncertainRow): UncertainCardItem {
  return {
    card: mapCard(row),
    selfRating: row.self_rating,
    lastReviewedAt: row.last_reviewed_at,
  };
}

export async function getUncertainCards(
  deckId?: string,
): Promise<UncertainCardItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<UncertainRow>(
    `SELECT ${CARD_COLUMNS}, l.self_rating, l.answered_at AS last_reviewed_at
     FROM cards c
     JOIN decks d ON d.id = c.deck_id
     JOIN review_logs l ON l.card_id = c.id
     WHERE l.id = (SELECT MAX(id) FROM review_logs WHERE card_id = c.id)
       AND l.self_rating IN ('fuzzy', 'unknown')
       AND l.is_correct = 1
       AND d.enabled = 1
       ${deckId ? 'AND c.deck_id = ?' : ''}
     ORDER BY l.answered_at DESC`,
    ...(deckId ? [deckId] : []),
  );
  return rows.map(mapUncertain).filter((item) => isSupportedType(item.card.type));
}

export async function requeueWrongCard(cardId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE review_states
     SET due_at = ?, status = 'lapsed'
     WHERE card_id = ?`,
    new Date().toISOString(),
    cardId,
  );
}

export async function getUnsupportedCardCount(): Promise<number> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ type: string }>('SELECT type FROM cards');
  return rows.filter((row) => !isSupportedType(row.type)).length;
}

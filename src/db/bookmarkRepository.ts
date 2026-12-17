import type { Card, Deck } from '@/types';
import { getDatabase } from './database';
import {
  mapCard,
  mapDeck,
  type CardRow,
  type DeckRow,
} from './mappers';

export type BookmarkedCardItem = {
  card: Card | null;
  cardId: string;
  question: string;
  type: string;
  deck: Deck;
  markedAt: string;
  answerRaw: string | null;
};

type BookmarkRow = CardRow & {
  bookmark_card_id: string;
  created_at: string;
  answer_raw: string | null;
  bookmark_deck_id: string;
  deck_name: string;
  deck_code: string;
  deck_description: string | null;
  deck_accent: string;
  deck_sort_order: number;
  deck_enabled: number;
};

function mapBookmark(row: BookmarkRow): BookmarkedCardItem {
  let card: Card | null = null;
  try {
    card = mapCard(row);
  } catch {
    // 新版题型或损坏 JSON 仍保留收藏入口，由界面做不支持降级。
  }
  const deckRow: DeckRow = {
    id: row.bookmark_deck_id,
    name: row.deck_name,
    code: row.deck_code,
    description: row.deck_description,
    accent: row.deck_accent,
    sort_order: row.deck_sort_order,
    enabled: row.deck_enabled,
  };
  return {
    card,
    cardId: row.bookmark_card_id,
    question: row.question,
    type: row.type,
    deck: mapDeck(deckRow),
    markedAt: row.created_at,
    answerRaw: row.answer_raw,
  };
}

export async function listBookmarkedCardIds(
  cardIds: string[],
): Promise<Set<string>> {
  if (cardIds.length === 0) {
    return new Set();
  }
  const db = await getDatabase();
  const placeholders = cardIds.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ card_id: string }>(
    `SELECT card_id FROM card_bookmarks WHERE card_id IN (${placeholders})`,
    ...cardIds,
  );
  return new Set(rows.map((row) => row.card_id));
}

export async function setCardBookmarked(
  cardId: string,
  marked: boolean,
): Promise<void> {
  const db = await getDatabase();
  if (marked) {
    await db.runAsync(
      `INSERT INTO card_bookmarks (card_id, created_at) VALUES (?, ?)
       ON CONFLICT(card_id) DO NOTHING`,
      cardId,
      new Date().toISOString(),
    );
    return;
  }
  await db.runAsync('DELETE FROM card_bookmarks WHERE card_id = ?', cardId);
}

export async function getBookmarkCount(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM card_bookmarks',
  );
  return row?.count ?? 0;
}

export async function listBookmarkedCards(): Promise<BookmarkedCardItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<BookmarkRow>(
    `SELECT c.id, c.deck_id, c.type, c.question, c.code, c.options,
            c.answer, c.payload, c.explain, c.tags, c.difficulty,
            c.source, c.verified_at, c.sort_order,
            b.card_id AS bookmark_card_id, b.created_at,
            d.id AS bookmark_deck_id, d.name AS deck_name,
            d.code AS deck_code, d.description AS deck_description,
            d.accent AS deck_accent, d.sort_order AS deck_sort_order,
            d.enabled AS deck_enabled,
            (SELECT l.answer_raw FROM review_logs l
             WHERE l.card_id = c.id ORDER BY l.id DESC LIMIT 1) AS answer_raw
     FROM card_bookmarks b
     JOIN cards c ON c.id = b.card_id
     JOIN decks d ON d.id = c.deck_id
     ORDER BY b.created_at DESC, b.card_id ASC`,
  );
  return rows.map(mapBookmark);
}

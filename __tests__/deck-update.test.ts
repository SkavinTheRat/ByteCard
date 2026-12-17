/// <reference types="jest" />

jest.mock('@/db/database', () => ({ getDatabase: jest.fn() }));

import { DatabaseSync } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { applyDeckBundle } from '@/db/applyBundle';
import { getDatabase } from '@/db/database';
import { loadBundledDeck } from '@/db/seed';
import { buildSessionQueue } from '@/db/sessionQueueRepository';

type SqlValue = string | number | null;

function values(params: unknown[]): SqlValue[] {
  return params.map((value) => {
    if (typeof value === 'boolean') return Number(value);
    if (value === undefined) return null;
    return value as SqlValue;
  });
}

function makeDatabase(sqlite: DatabaseSync) {
  return {
    execAsync: async (sql: string) => {
      sqlite.exec(sql);
    },
    runAsync: async (sql: string, ...params: unknown[]) => {
      const result = sqlite.prepare(sql).run(...values(params));
      return { changes: result.changes, lastInsertRowId: result.lastInsertRowid };
    },
    getAllAsync: async <T>(sql: string, ...params: unknown[]): Promise<T[]> =>
      sqlite.prepare(sql).all(...values(params)) as T[],
    getFirstAsync: async <T>(sql: string, ...params: unknown[]): Promise<T | null> =>
      (sqlite.prepare(sql).get(...values(params)) as T | undefined) ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error: unknown) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

describe('v9 题库更新数据保留', () => {
  let sqlite: DatabaseSync;

  beforeEach(() => {
    sqlite = new DatabaseSync(':memory:');
    sqlite.exec(`
      CREATE TABLE decks (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT NOT NULL,
        description TEXT, accent TEXT NOT NULL,
        sort_order INTEGER NOT NULL, enabled INTEGER NOT NULL
      );
      CREATE TABLE cards (
        id TEXT PRIMARY KEY, deck_id TEXT NOT NULL, type TEXT NOT NULL,
        question TEXT NOT NULL, code TEXT, options TEXT, answer TEXT NOT NULL,
        payload TEXT NOT NULL, explain TEXT NOT NULL, tags TEXT NOT NULL,
        difficulty INTEGER NOT NULL, ai_explain TEXT, source TEXT NOT NULL,
        verified_at TEXT, sort_order INTEGER NOT NULL
      );
      CREATE TABLE review_states (
        card_id TEXT PRIMARY KEY, ease REAL NOT NULL DEFAULT 2.5,
        interval_days INTEGER NOT NULL DEFAULT 0,
        reps INTEGER NOT NULL DEFAULT 0, lapses INTEGER NOT NULL DEFAULT 0,
        due_at TEXT NOT NULL,
        last_quality INTEGER, last_reviewed_at TEXT,
        status TEXT NOT NULL DEFAULT 'new',
        high_quality_streak INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE review_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, card_id TEXT NOT NULL,
        deck_id TEXT NOT NULL, quality INTEGER NOT NULL, is_correct INTEGER NOT NULL,
        elapsed_ms INTEGER NOT NULL, answer_raw TEXT, day TEXT NOT NULL,
        answered_at TEXT NOT NULL, self_rating TEXT
      );
      CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE card_bookmarks (card_id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
    `);
    jest.mocked(getDatabase).mockImplementation(
      async () => makeDatabase(sqlite) as unknown as SQLiteDatabase,
    );
  });

  afterEach(() => {
    sqlite.close();
    jest.mocked(getDatabase).mockReset();
  });

  it('UPSERT 新增课程且保留复习、日志、设置与收藏', async () => {
    const current = loadBundledDeck();
    const previousCards = current.cards.filter(
      (card) => !card.id.startsWith('ds-l08-') && !card.id.startsWith('ds-l09-'),
    );
    await applyDeckBundle({
      ...current,
      version: 9,
      cards: previousCards,
      decks: current.decks.filter((deck) => deck.id !== 'ds-l08-l09'),
    });
    const db = makeDatabase(sqlite);
    await db.runAsync(
      `UPDATE review_states SET ease = 2.9, reps = 7 WHERE card_id = 'ds-001'`,
    );
    await db.runAsync(
      `INSERT INTO review_logs (
        card_id, deck_id, quality, is_correct, elapsed_ms, answer_raw,
        day, answered_at, self_rating
      ) VALUES ('ds-001', 'ds', 5, 1, 1200, '{"kind":"index","value":0}',
        '2026-12-16', '2026-12-16T10:00:00Z', 'know')`,
    );
    await db.runAsync(
      `INSERT INTO settings (key, value) VALUES ('appearance_theme', 'light')`,
    );
    await db.runAsync(
      `INSERT INTO card_bookmarks (card_id, created_at)
       VALUES ('ds-001', '2026-12-16T10:00:00Z')`,
    );

    await applyDeckBundle(current);

    const state = await db.getFirstAsync<{ ease: number; reps: number }>(
      `SELECT ease, reps FROM review_states WHERE card_id = 'ds-001'`,
    );
    expect(state).toEqual({ ease: 2.9, reps: 7 });
    expect(
      await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) AS count FROM review_logs',
      ),
    ).toEqual({ count: 1 });
    expect(
      await db.getFirstAsync<{ value: string }>(
        `SELECT value FROM settings WHERE key = 'appearance_theme'`,
      ),
    ).toEqual({ value: 'light' });
    expect(
      await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) AS count FROM card_bookmarks',
      ),
    ).toEqual({ count: 1 });
    expect(
      await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count FROM cards WHERE id LIKE 'ds-l08-%'`,
      ),
    ).toEqual({ count: 70 });
    expect(
      await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count FROM cards WHERE id LIKE 'ds-l09-%'`,
      ),
    ).toEqual({ count: 120 });
    expect(
      await db.getFirstAsync<{ value: string }>(
        `SELECT value FROM settings WHERE key = 'deck_version'`,
      ),
    ).toEqual({ value: '10' });
    expect(
      await db.getFirstAsync<{ deck_id: string }>(
        `SELECT deck_id FROM cards WHERE id = 'ds-l08-001'`,
      ),
    ).toEqual({ deck_id: 'ds-l08-l09' });
    const queue = await buildSessionQueue({ mode: 'learning', deckId: 'ds-l08-l09' });
    expect(queue.length).toBeGreaterThan(0);
    expect(queue.every((card) => card.deckId === 'ds-l08-l09')).toBe(true);
    expect(await applyDeckBundle(current)).toBeNull();
  });
});

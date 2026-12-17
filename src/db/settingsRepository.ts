import { getDatabase } from './database';

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value,
  );
}

export async function getLibrarySummary(): Promise<{
  cards: number;
  decks: number;
}> {
  const db = await getDatabase();
  const cardRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM cards',
  );
  const deckRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM decks',
  );
  return { cards: cardRow?.count ?? 0, decks: deckRow?.count ?? 0 };
}

// active_deck_id 为空、被禁用或不认识时，自动选择 sort_order 最小的
// 已启用学科并写回。
export async function getActiveDeckId(): Promise<string | null> {
  const db = await getDatabase();
  const saved = await getSetting('active_deck_id');
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM decks WHERE enabled = 1 ORDER BY sort_order ASC',
  );
  if (saved && rows.some((row) => row.id === saved)) {
    return saved;
  }
  const fallback = rows[0]?.id ?? null;
  if (fallback !== null && fallback !== saved) {
    await setSetting('active_deck_id', fallback);
  }
  return fallback;
}

const MAX_RECENT_CONSOLIDATE_SESSIONS = 2;

export async function getRecentConsolidateSessions(): Promise<string[][]> {
  const raw = await getSetting('recent_consolidate_ids');
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is string[] =>
          Array.isArray(item) &&
          item.every((id) => typeof id === 'string'),
      )
      .slice(0, MAX_RECENT_CONSOLIDATE_SESSIONS);
  } catch {
    return [];
  }
}

export async function recordConsolidateSession(
  cardIds: string[],
): Promise<void> {
  const sessions = await getRecentConsolidateSessions();
  const next = [cardIds, ...sessions].slice(0, MAX_RECENT_CONSOLIDATE_SESSIONS);
  await setSetting('recent_consolidate_ids', JSON.stringify(next));
}

export async function buildLearningRecordExport(): Promise<string> {
  const db = await getDatabase();
  const [reviewStates, reviewLogs, settings, bookmarks] = await Promise.all([
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM review_states'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM review_logs'),
    db.getAllAsync<{ key: string; value: string }>(
      "SELECT key, value FROM settings WHERE key <> 'ai_api_key'",
    ),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM card_bookmarks'),
  ]);
  return JSON.stringify(
    {
      format: 'bytecard-learning-v1',
      exportedAt: new Date().toISOString(),
      reviewStates,
      reviewLogs,
      settings: Object.fromEntries(settings.map((row) => [row.key, row.value])),
      bookmarks,
    },
    null,
    2,
  );
}

export async function resetProgress(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM review_logs');
    await db.runAsync('DELETE FROM review_states');
    await db.runAsync(
      `INSERT INTO review_states (card_id, due_at, status)
       SELECT id, ?, 'new' FROM cards`,
      new Date().toISOString(),
    );
  });
}

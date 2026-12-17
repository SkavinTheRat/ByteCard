import { getDatabase } from './database';
import { CREATE_CARD_BOOKMARKS } from './schema';

async function progressRowCounts(): Promise<{
  cards: number;
  states: number;
  logs: number;
}> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    cards: number;
    states: number;
    logs: number;
  }>(
    `SELECT (SELECT COUNT(*) FROM cards) AS cards,
            (SELECT COUNT(*) FROM review_states) AS states,
            (SELECT COUNT(*) FROM review_logs) AS logs`,
  );
  return {
    cards: row?.cards ?? 0,
    states: row?.states ?? 0,
    logs: row?.logs ?? 0,
  };
}

async function addColumnIfMissing(
  table: string,
  columns: Set<string>,
  name: string,
  ddl: string,
): Promise<void> {
  if (columns.has(name)) return;
  const db = await getDatabase();
  await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${ddl};`);
  columns.add(name);
}

async function tableColumns(table: string): Promise<Set<string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  return new Set(rows.map((row) => row.name));
}

export async function migrateV4(): Promise<void> {
  const db = await getDatabase();
  const stateColumns = await tableColumns('review_states');
  const logColumns = await tableColumns('review_logs');
  const before = await progressRowCounts();
  await db.withTransactionAsync(async () => {
    await addColumnIfMissing(
      'review_states', stateColumns, 'high_quality_streak',
      'high_quality_streak INTEGER NOT NULL DEFAULT 0',
    );
    await addColumnIfMissing(
      'review_logs', logColumns, 'self_rating', 'self_rating TEXT',
    );
    const after = await progressRowCounts();
    if (
      before.cards !== after.cards ||
      before.states !== after.states ||
      before.logs !== after.logs
    ) {
      throw new Error('v4 迁移后数据量发生变化');
    }
    await db.execAsync('PRAGMA user_version = 4;');
  });
}

export async function migrateV5(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync(CREATE_CARD_BOOKMARKS);
    await db.execAsync('PRAGMA user_version = 5;');
  });
}

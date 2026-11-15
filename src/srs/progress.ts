import { isMastered } from './mastery';

export type DeckLearningProgress = {
  deckId: string;
  total: number;
  learned: number;
  mastered: number;
  newCards: number;
  due: number;
  learningPercent: number;
  masteryPercent: number;
};

export type DeckProgressRow = {
  cardId: string;
  type: string;
  source: string;
  verifiedAt: string | null;
  deckEnabled: boolean;
  status: string;
  dueAt: string;
  intervalDays: number;
  lastQuality: number | null;
  highQualityStreak: number;
  hasLogs: boolean;
};

export function summarizeDeckProgress(input: {
  deckId: string;
  rows: DeckProgressRow[];
  now: Date;
  isSupportedType: (type: string) => boolean;
}): DeckLearningProgress {
  const eligible = input.rows.filter(
    (row) =>
      row.deckEnabled &&
      (row.source === 'seed' || row.verifiedAt !== null) &&
      input.isSupportedType(row.type),
  );
  const nowIso = input.now.toISOString();
  const learnedRows = eligible.filter(
    (row) => row.status !== 'new' || row.hasLogs,
  );
  // 掌握是已学习的子集：lastQuality 非空必然作答过，这里显式收敛防止脏数据。
  const mastered = learnedRows.filter((row) =>
    isMastered({
      highQualityStreak: row.highQualityStreak,
      intervalDays: row.intervalDays,
      lastQuality: row.lastQuality,
    }),
  ).length;
  const due = learnedRows.filter((row) => row.dueAt <= nowIso).length;
  const total = eligible.length;
  const learned = learnedRows.length;
  return {
    deckId: input.deckId,
    total,
    learned,
    mastered,
    newCards: total - learned,
    due,
    learningPercent: total > 0 ? learned / total : 0,
    masteryPercent: total > 0 ? mastered / total : 0,
  };
}

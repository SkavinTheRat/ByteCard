import type { GradeResult } from '@/cards/registry';
import {
  updateHighQualityStreak,
  type SelfRating,
} from '@/srs/selfAssessment';
import { schedule, type SM2State } from '@/srs/sm2';
import { todayKey } from '@/utils/date';
import { getDatabase } from './database';

export async function submitAnswer(input: {
  cardId: string;
  deckId: string;
  quality: number;
  isCorrect: boolean;
  elapsedMs: number;
  answerRaw?: string;
  grade?: GradeResult;
  selfRating?: SelfRating;
}): Promise<{
  nextDueAt: string;
  intervalDays: number;
  ease: number;
  status: string;
}> {
  const db = await getDatabase();
  const now = new Date();
  let result = schedule(
    { ease: 2.5, intervalDays: 0, reps: 0, lapses: 0 },
    input.quality,
    now,
  );
  await db.withTransactionAsync(async () => {
    const current = await db.getFirstAsync<{
      ease: number;
      interval_days: number;
      reps: number;
      lapses: number;
      high_quality_streak: number;
    }>(
      `SELECT ease, interval_days, reps, lapses, high_quality_streak
       FROM review_states WHERE card_id = ?`,
      input.cardId,
    );
    const state: SM2State = current
      ? {
          ease: current.ease,
          intervalDays: current.interval_days,
          reps: current.reps,
          lapses: current.lapses,
        }
      : { ease: 2.5, intervalDays: 0, reps: 0, lapses: 0 };
    result = schedule(state, input.quality, now);
    const highQualityStreak = updateHighQualityStreak({
      previous: current?.high_quality_streak ?? 0,
      quality: input.quality,
    });
    await db.runAsync(
      `INSERT INTO review_states (
        card_id, ease, interval_days, reps, lapses, due_at,
        last_quality, last_reviewed_at, status, high_quality_streak
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(card_id) DO UPDATE SET
        ease = excluded.ease,
        interval_days = excluded.interval_days,
        reps = excluded.reps,
        lapses = excluded.lapses,
        due_at = excluded.due_at,
        last_quality = excluded.last_quality,
        last_reviewed_at = excluded.last_reviewed_at,
        status = excluded.status,
        high_quality_streak = excluded.high_quality_streak`,
      input.cardId,
      result.ease,
      result.intervalDays,
      result.reps,
      result.lapses,
      result.nextDueAt.toISOString(),
      input.quality,
      now.toISOString(),
      result.status,
      highQualityStreak,
    );
    await db.runAsync(
      `INSERT INTO review_logs (
        card_id, deck_id, quality, is_correct, elapsed_ms,
        answer_raw, day, answered_at, self_rating
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.cardId,
      input.deckId,
      input.quality,
      input.isCorrect ? 1 : 0,
      input.elapsedMs,
      input.answerRaw ?? null,
      todayKey(now),
      now.toISOString(),
      input.selfRating ?? null,
    );
  });
  return {
    nextDueAt: result.nextDueAt.toISOString(),
    intervalDays: result.intervalDays,
    ease: result.ease,
    status: result.status,
  };
}

import { listStudyDays } from '@/db/progressRepository';
import { getSetting, setSetting } from '@/db/settingsRepository';
import { todayKey } from '@/utils/date';

export type ReviewCycleStatus = {
  cycleDays: 3 | 4;
  // 今天之前、anchor 之后的不同学习日数；同一天学多轮只算 1 天。
  completedStudyDays: number;
  shouldPrompt: boolean;
  isDueToday: boolean;
};

export function normalizeCycleDays(value: string | null): 3 | 4 {
  return value === '3' ? 3 : 4;
}

export function computeReviewCycleStatus(input: {
  studyDays: ReadonlyArray<string>;
  anchorDay: string;
  todayKey: string;
  cycleDays: 3 | 4;
}): ReviewCycleStatus {
  // 同一自然日学多轮只算 1 天。
  const uniqueDays = new Set(input.studyDays);
  const completedStudyDays = [...uniqueDays].filter(
    (day) =>
      day < input.todayKey &&
      (input.anchorDay === '' || day > input.anchorDay),
  ).length;
  // 周期 N 天：今天之前攒够 N-1 个学习日，今天就是复习日。
  const shouldPrompt = completedStudyDays >= input.cycleDays - 1;
  return {
    cycleDays: input.cycleDays,
    completedStudyDays,
    shouldPrompt,
    isDueToday: shouldPrompt && input.anchorDay !== input.todayKey,
  };
}

export async function getReviewCycleStatus(
  now: Date = new Date(),
): Promise<ReviewCycleStatus> {
  const [daysSetting, anchor, studyDays] = await Promise.all([
    getSetting('review_cycle_days'),
    getSetting('review_cycle_anchor_day'),
    listStudyDays(),
  ]);
  return computeReviewCycleStatus({
    studyDays,
    anchorDay: anchor ?? '',
    todayKey: todayKey(now),
    cycleDays: normalizeCycleDays(daysSetting),
  });
}

export async function completeReviewCycle(
  today: string = todayKey(),
): Promise<void> {
  await setSetting('review_cycle_anchor_day', today);
}

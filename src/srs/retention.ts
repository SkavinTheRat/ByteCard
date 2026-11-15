// 启发式保持率预测：指数衰减模型，仅用于产品展示，不是经过校准的记忆模型。
const DAY_MS = 86_400_000;
const TARGET_RETENTION = 0.9;
const MIN_PREDICTED = 0.05;

export type RetentionPoint = {
  dayOffset: number;
  predicted: number;
};

export type RetentionInput = {
  now: Date;
  lastReviewedAt: string | null;
  dueAt: string;
  intervalDays: number;
  lastQuality: number | null;
};

function stabilityDays(intervalDays: number, lastQuality: number | null): number {
  let stability = Math.max(1, intervalDays / -Math.log(TARGET_RETENTION));
  if (lastQuality !== null && lastQuality <= 2) {
    stability *= 0.7;
  } else if (lastQuality === 3) {
    stability *= 0.85;
  }
  return stability;
}

function clampPredicted(value: number): number {
  return Math.min(1, Math.max(MIN_PREDICTED, value));
}

export function estimateRetention(input: RetentionInput): number | null {
  if (!input.lastReviewedAt || input.intervalDays <= 0) {
    return null;
  }
  const reviewedAt = new Date(input.lastReviewedAt).getTime();
  if (Number.isNaN(reviewedAt)) {
    return null;
  }
  const elapsedDays = Math.max(0, input.now.getTime() - reviewedAt) / DAY_MS;
  const predicted = Math.exp(
    -elapsedDays / stabilityDays(input.intervalDays, input.lastQuality),
  );
  return clampPredicted(predicted);
}

export function buildRetentionCurve(
  input: RetentionInput & { days?: number },
): RetentionPoint[] {
  const days = input.days ?? 14;
  if (!input.lastReviewedAt || input.intervalDays <= 0) {
    return [];
  }
  const points: RetentionPoint[] = [];
  for (let dayOffset = 0; dayOffset <= days; dayOffset += 1) {
    const at = new Date(input.now.getTime() + dayOffset * DAY_MS);
    const predicted = estimateRetention({ ...input, now: at });
    if (predicted === null) {
      return [];
    }
    points.push({ dayOffset, predicted });
  }
  return points;
}

export function averageRetentionCurves(
  curves: ReadonlyArray<ReadonlyArray<RetentionPoint>>,
): RetentionPoint[] {
  const first = curves[0];
  if (!first) {
    return [];
  }
  const result: RetentionPoint[] = [];
  for (let index = 0; index < first.length; index += 1) {
    let sum = 0;
    let count = 0;
    let dayOffset = first[index]?.dayOffset ?? index;
    for (const curve of curves) {
      const point = curve[index];
      if (point) {
        sum += point.predicted;
        count += 1;
        dayOffset = point.dayOffset;
      }
    }
    if (count > 0) {
      result.push({ dayOffset, predicted: sum / count });
    }
  }
  return result;
}

export function isMastered(input: {
  highQualityStreak: number;
  intervalDays: number;
  lastQuality: number | null;
}): boolean {
  return (
    input.highQualityStreak >= 2 &&
    input.intervalDays >= 21 &&
    input.lastQuality !== null &&
    input.lastQuality >= 4
  );
}

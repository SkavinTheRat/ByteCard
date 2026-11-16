export function parseEnabledDecks(value: string | null): Set<string> {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((item): item is string => typeof item === 'string'),
      );
    }
  } catch {
    // 无效设置回落到默认全选。
  }
  return new Set(['ds', 'co', 'os', 'cn', 'ai', 'agent']);
}

export function parseLearnedDecks(value: string | null): Set<string> {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((item): item is string => typeof item === 'string'),
      );
    }
  } catch {
    // 无效设置回落到「都未学会」。
  }
  return new Set();
}

export function parseLearningTagOrder(
  value: string | null,
): Record<string, string[]> {
  try {
    const parsed: unknown = JSON.parse(value ?? '{}');
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, string[]> = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (Array.isArray(entry)) {
        result[key] = entry.filter(
          (item): item is string => typeof item === 'string',
        );
      }
    }
    return result;
  } catch {
    return {};
  }
}

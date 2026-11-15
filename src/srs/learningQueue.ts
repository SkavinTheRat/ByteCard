import type { Card } from '@/types';

export type LearningQueueCard = {
  card: Card;
  isNew: boolean;
  isDue: boolean;
  isUncertain: boolean;
  lastQuality: number | null;
  dueAt: string | null;
  mastered: boolean;
};

export const OTHER_TAG = '__other__';

// 未配置的标签按卡片首次出现的稳定顺序追加到人工顺序之后。
// 标签标准化只做首尾空格清理。
export function resolveTagOrder(input: {
  cardsTags: ReadonlyArray<ReadonlyArray<string>>;
  configured: ReadonlyArray<string>;
}): string[] {
  const order: string[] = [];
  const seen = new Set<string>();
  for (const raw of input.configured) {
    const tag = raw.trim();
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      order.push(tag);
    }
  }
  for (const tags of input.cardsTags) {
    for (const raw of tags) {
      const tag = raw.trim();
      if (tag && !seen.has(tag)) {
        seen.add(tag);
        order.push(tag);
      }
    }
  }
  return order;
}

function groupTagOf(card: Card, tagIndex: Map<string, number>): string {
  let best: string | null = null;
  let bestIndex = Number.POSITIVE_INFINITY;
  for (const raw of card.tags) {
    const tag = raw.trim();
    const index = tagIndex.get(tag);
    if (index !== undefined && index < bestIndex) {
      bestIndex = index;
      best = tag;
    }
  }
  return best ?? OTHER_TAG;
}

function compareWithinGroup(
  a: LearningQueueCard,
  b: LearningQueueCard,
): number {
  if (a.mastered !== b.mastered) {
    return a.mastered ? 1 : -1;
  }
  if (a.card.difficulty !== b.card.difficulty) {
    return a.card.difficulty - b.card.difficulty;
  }
  const sortDelta = (a.card.sortOrder ?? 0) - (b.card.sortOrder ?? 0);
  if (sortDelta !== 0) {
    return sortDelta;
  }
  return a.card.id < b.card.id ? -1 : a.card.id > b.card.id ? 1 : 0;
}

export function buildLearningQueue(input: {
  cards: LearningQueueCard[];
  tagOrder: string[];
  newLimit: number;
  reviewLimit: number;
}): LearningQueueCard[] {
  const candidates = input.cards.filter(
    (item) => item.isNew || item.isDue || item.isUncertain,
  );
  const fresh = candidates
    .filter((item) => item.isNew)
    .slice(0, Math.max(0, input.newLimit));
  const reviewish = candidates
    .filter((item) => !item.isNew)
    .sort((a, b) => {
      if (a.isDue !== b.isDue) {
        return a.isDue ? -1 : 1;
      }
      const aDue = a.dueAt ?? '';
      const bDue = b.dueAt ?? '';
      if (aDue !== bDue) {
        return aDue < bDue ? -1 : 1;
      }
      return a.card.id < b.card.id ? -1 : a.card.id > b.card.id ? 1 : 0;
    })
    .slice(0, Math.max(0, input.reviewLimit));
  const pool = [...fresh, ...reviewish];

  const effectiveOrder = resolveTagOrder({
    cardsTags: pool.map((item) => item.card.tags),
    configured: input.tagOrder,
  });
  const tagIndex = new Map(effectiveOrder.map((tag, index) => [tag, index]));

  const groups = new Map<string, LearningQueueCard[]>();
  for (const item of pool) {
    const tag = groupTagOf(item.card, tagIndex);
    const list = groups.get(tag) ?? [];
    list.push(item);
    groups.set(tag, list);
  }

  const result: LearningQueueCard[] = [];
  for (const tag of effectiveOrder) {
    const list = groups.get(tag);
    if (list) {
      result.push(...list.sort(compareWithinGroup));
    }
  }
  const others = groups.get(OTHER_TAG);
  if (others) {
    result.push(...others.sort(compareWithinGroup));
  }
  return result;
}

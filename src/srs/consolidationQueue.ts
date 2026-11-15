import type { Card } from '@/types';

export type ConsolidationQueueCard = {
  card: Card;
  isDue: boolean;
  isUncertain: boolean;
};

const PRIORITY_RATIO = 0.6;

function shuffled<T>(items: ReadonlyArray<T>, random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const temp = result[index]!;
    result[index] = result[swap]!;
    result[swap] = temp;
  }
  return result;
}

export function buildConsolidationQueue(input: {
  cards: ConsolidationQueueCard[];
  limit: number;
  recentCardIds: string[];
  random: () => number;
}): Card[] {
  const limit = Math.max(0, Math.floor(input.limit));
  if (limit === 0 || input.cards.length === 0) {
    return [];
  }
  const recent = new Set(input.recentCardIds);

  const priority = shuffled(
    input.cards.filter((item) => item.isDue || item.isUncertain),
    input.random,
  );
  const taken = priority.slice(0, Math.floor(limit * PRIORITY_RATIO));

  // 剩余名额只从非优先池的卡里抽，否则到期卡会从“其他已学卡”里漏回去，
  // 优先池就超过 60% 了。
  const rest = input.cards.filter(
    (item) => !item.isDue && !item.isUncertain,
  );
  const freshRest = shuffled(
    rest.filter((item) => !recent.has(item.card.id)),
    input.random,
  );
  const staleRest = shuffled(
    rest.filter((item) => recent.has(item.card.id)),
    input.random,
  );
  // 先尽量避开最近两轮出现过的卡；候选不足时再把它们放回。
  const fillers = [...freshRest, ...staleRest].slice(0, limit - taken.length);

  return shuffled(
    [...taken, ...fillers].map((item) => item.card),
    input.random,
  );
}

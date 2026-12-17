import { zh } from '@/i18n/zh';
import type { Card } from '@/types';

export function formatCorrectAnswer(card: Card): string {
  if (card.type === 'single') {
    return card.options[card.answer.index] ?? '';
  }
  if (card.type === 'multi') {
    return card.answer.indices
      .map((index) => card.options[index])
      .filter((option): option is string => typeof option === 'string')
      .join(' · ');
  }
  if (card.type === 'fill') {
    return card.answer.accept.join(' / ');
  }
  return card.answer.value ? zh.judge.true : zh.judge.false;
}

function optionAt(card: Card, index: number): string | null {
  if (card.type === 'single' || card.type === 'multi') {
    return card.options[index] ?? null;
  }
  if (card.type === 'judge') {
    if (index === 0) return zh.judge.true;
    if (index === 1) return zh.judge.false;
  }
  return null;
}

export function formatStoredAnswer(card: Card, raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const kind = (parsed as { kind?: unknown }).kind;
    const value = (parsed as { value?: unknown }).value;
    if (kind === 'text' && typeof value === 'string') return value;
    if (kind === 'index' && typeof value === 'number') {
      return optionAt(card, value);
    }
    if (kind === 'indices' && Array.isArray(value)) {
      const options = value.map((index) =>
        typeof index === 'number' ? optionAt(card, index) : null,
      );
      return options.every((option): option is string => option !== null)
        ? options.join(' · ')
        : null;
    }
    return null;
  } catch {
    return null;
  }
}

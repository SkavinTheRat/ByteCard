import { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';
import {
  listBookmarkedCardIds,
  setCardBookmarked,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import type { Card } from '@/types';

export function useCardBookmarks(cards: Card[], currentCard?: Card) {
  const [markedIds, setMarkedIds] = useState<Set<string>>(new Set());
  const cardIds = useMemo(() => cards.map((card) => card.id), [cards]);

  useEffect(() => {
    let active = true;
    listBookmarkedCardIds(cardIds)
      .then((ids) => {
        if (active) setMarkedIds(ids);
      })
      .catch((error: unknown) => {
        console.warn('收藏读取失败', error);
        showToast(zh.bookmarks.loadError);
      });
    return () => {
      active = false;
    };
  }, [cardIds]);

  async function toggle(): Promise<void> {
    if (!currentCard) return;
    const id = currentCard.id;
    const previous = markedIds.has(id);
    const nextIds = new Set(markedIds);
    if (previous) nextIds.delete(id);
    else nextIds.add(id);
    setMarkedIds(nextIds);
    void Haptics.selectionAsync().catch(() => undefined);
    try {
      await setCardBookmarked(id, !previous);
    } catch (error: unknown) {
      console.warn('收藏保存失败', error);
      setMarkedIds((current) => {
        const reverted = new Set(current);
        if (previous) reverted.add(id);
        else reverted.delete(id);
        return reverted;
      });
      showToast(zh.bookmarks.saveError);
    }
  }

  return {
    marked: currentCard ? markedIds.has(currentCard.id) : false,
    toggle,
  };
}

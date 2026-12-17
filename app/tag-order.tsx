import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getActiveDeckId,
  getSetting,
  listCardsByDeck,
  listDecks,
  setSetting,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import { resolveTagOrder } from '@/srs/learningQueue';
import { showToast } from '@/store/toastStore';
import { colors, useThemedStyles } from '@/theme';
import { GradientBackground } from '@/components/GradientBackground';
import type { Deck } from '@/types';
import { parseLearningTagOrder } from '@/utils/settings';
import { tagOrderStyles } from '@/components/TagOrderStyles';

export default function TagOrderScreen() {
  const { styles, colors } = useThemedStyles(tagOrderStyles);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [deckId, setDeckId] = useState('');
  const [order, setOrder] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState(false);

  const loadDeck = useCallback(async (targetDeckId: string) => {
    const [cards, rawOrder] = await Promise.all([
      listCardsByDeck(targetDeckId),
      getSetting('learning_tag_order'),
    ]);
    const tally: Record<string, number> = {};
    for (const card of cards) {
      for (const raw of card.tags) {
        const tag = raw.trim();
        if (tag) {
          tally[tag] = (tally[tag] ?? 0) + 1;
        }
      }
    }
    const configured = parseLearningTagOrder(rawOrder)[targetDeckId] ?? [];
    setCounts(tally);
    setOrder(
      resolveTagOrder({
        cardsTags: cards.map((card) => card.tags),
        configured,
      }),
    );
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [deckRows, activeDeckId] = await Promise.all([
        listDecks(),
        getActiveDeckId(),
      ]);
      const enabledDecks = deckRows.filter((deck) => deck.enabled);
      setDecks(enabledDecks);
      const initial =
        enabledDecks.find((deck) => deck.id === activeDeckId)?.id ??
        enabledDecks[0]?.id ??
        '';
      setDeckId(initial);
      if (initial) {
        await loadDeck(initial);
      }
    } catch (error: unknown) {
      console.warn('标签顺序读取失败', error);
      setFailed(true);
    }
  }, [loadDeck]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function persist(next: string[]) {
    const raw = await getSetting('learning_tag_order');
    const all = parseLearningTagOrder(raw);
    all[deckId] = next;
    await setSetting('learning_tag_order', JSON.stringify(all));
  }

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= order.length) {
      return;
    }
    const next = [...order];
    const temp = next[index]!;
    next[index] = next[target]!;
    next[target] = temp;
    setOrder(next);
    void persist(next).catch((error: unknown) => {
      console.warn('标签顺序保存失败', error);
      showToast(zh.tagOrder.loadError);
    });
  }

  async function reset() {
    try {
      const raw = await getSetting('learning_tag_order');
      const all = parseLearningTagOrder(raw);
      delete all[deckId];
      await setSetting('learning_tag_order', JSON.stringify(all));
      await loadDeck(deckId);
      showToast(zh.tagOrder.resetDone);
    } catch (error: unknown) {
      console.warn('标签顺序重置失败', error);
      showToast(zh.tagOrder.loadError);
    }
  }

  async function selectDeck(id: string) {
    setDeckId(id);
    try {
      await loadDeck(id);
    } catch (error: unknown) {
      console.warn('标签顺序读取失败', error);
      setFailed(true);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <GradientBackground />
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={zh.common.back}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.back()}
        >
          <Ionicons color={colors.text} name="arrow-back" size={24} />
        </Pressable>
        <Text style={styles.title}>{zh.tagOrder.title}</Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.deckRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.deckChips}>
            {decks.map((deck) => (
              <Pressable
                accessibilityRole="button"
                key={deck.id}
                onPress={() => void selectDeck(deck.id)}
                style={[
                  styles.chip,
                  deck.id === deckId && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    deck.id === deckId && styles.chipTextActive,
                  ]}
                >
                  {deck.code}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {failed ? <Text style={styles.error}>{zh.tagOrder.loadError}</Text> : null}
        {!failed && order.length === 0 ? (
          <Text style={styles.empty}>{zh.tagOrder.empty}</Text>
        ) : null}
        {!failed &&
          order.map((tag, index) => (
            <View key={tag} style={styles.row}>
              <Text style={styles.index}>{index + 1}</Text>
              <View style={styles.rowBody}>
                <Text style={styles.tag}>{tag}</Text>
                <Text style={styles.count}>
                  {zh.tagOrder.cardCount(counts[tag] ?? 0)}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={zh.tagOrder.moveUp}
                accessibilityRole="button"
                disabled={index === 0}
                hitSlop={8}
                onPress={() => move(index, -1)}
                style={styles.moveButton}
              >
                <Ionicons
                  color={index === 0 ? colors.textMute : colors.text}
                  name="arrow-up"
                  size={18}
                />
              </Pressable>
              <Pressable
                accessibilityLabel={zh.tagOrder.moveDown}
                accessibilityRole="button"
                disabled={index === order.length - 1}
                hitSlop={8}
                onPress={() => move(index, 1)}
                style={styles.moveButton}
              >
                <Ionicons
                  color={
                    index === order.length - 1 ? colors.textMute : colors.text
                  }
                  name="arrow-down"
                  size={18}
                />
              </Pressable>
            </View>
          ))}
      </ScrollView>
      {order.length > 0 ? (
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => void reset()}
            style={styles.resetButton}
          >
            <Text style={styles.resetText}>{zh.tagOrder.reset}</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

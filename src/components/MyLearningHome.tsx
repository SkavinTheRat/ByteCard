import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getActiveDeckId,
  getBookmarkCount,
  getDeckLearningProgress,
  setSetting,
  type DeckLearningProgress,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import { colors, radius, space, type, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';
import { DeckCoverGrid } from './DeckCoverGrid';
import { LearningPlan } from './LearningPlan';
import { StatsOverviewCard } from './StatsOverviewCard';
import { StudyCalendar } from './StudyCalendar';
import { Screen } from './Screen';

type MyLearningHomeProps = {
  decks: Deck[];
  newLimit: number;
  onAdjust: () => void;
  onSettings: () => void;
};

export function MyLearningHome({
  decks,
  newLimit,
  onAdjust,
  onSettings,
}: MyLearningHomeProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  const insets = useSafeAreaInsets();
  const [activeDeckId, setActiveDeckId] = useState('');
  const [progress, setProgress] = useState<DeckLearningProgress | null>(null);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const activeDeck = decks.find((deck) => deck.id === activeDeckId);

  const load = useCallback(async () => {
    try {
      const [deckId, marked] = await Promise.all([
        getActiveDeckId(),
        getBookmarkCount(),
      ]);
      setActiveDeckId(deckId ?? '');
      setBookmarkCount(marked);
      setProgress(deckId ? await getDeckLearningProgress(deckId) : null);
      setFailed(false);
    } catch (error: unknown) {
      console.warn('我的学习读取失败', error);
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function selectDeck(id: string): Promise<void> {
    setSelectorOpen(false);
    const previous = activeDeckId;
    setActiveDeckId(id);
    try {
      await setSetting('active_deck_id', id);
      setProgress(await getDeckLearningProgress(id));
    } catch (error: unknown) {
      console.warn('当前学科保存失败', error);
      setActiveDeckId(previous);
      showToast(zh.me.loadError);
    }
  }

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + space.xxxl },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerAction} />
          <Text style={styles.title}>{zh.me.learningTitle}</Text>
          <Pressable
            accessibilityLabel={zh.me.preferences}
            accessibilityRole="button"
            hitSlop={8}
            onPress={onSettings}
            style={styles.headerAction}
          >
            <Ionicons color={colors.textDim} name="settings-outline" size={22} />
          </Pressable>
        </View>
        {failed ? <Text style={styles.error}>{zh.me.loadError}</Text> : null}
        {activeDeck ? (
          <LearningPlan
            deck={activeDeck}
            progress={progress}
            newLimit={newLimit}
            onAdjust={onAdjust}
            onSwitch={() => setSelectorOpen(true)}
          />
        ) : (
          <Text style={styles.empty}>{zh.me.decksEmpty}</Text>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/bookmarks')}
          style={({ pressed }) => [styles.bookmarkRow, pressed && styles.pressed]}
        >
          <Ionicons color={colors.primary} name="star-outline" size={21} />
          <Text style={styles.bookmarkLabel}>{zh.bookmarks.title}</Text>
          <Text style={styles.bookmarkCount}>{zh.bookmarks.count(bookmarkCount)}</Text>
          <Ionicons color={colors.textMute} name="chevron-forward" size={17} />
        </Pressable>
        <StatsOverviewCard />
        <StudyCalendar />
      </ScrollView>
      <DeckCoverGrid
        decks={decks}
        visible={selectorOpen}
        activeDeckId={activeDeckId}
        onClose={() => setSelectorOpen(false)}
        onSelect={(id) => void selectDeck(id)}
      />
    </Screen>
  );
}

const staticStyles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, gap: space.lg },
  header: { minHeight: 72, flexDirection: 'row', alignItems: 'center' },
  headerAction: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...type.title, color: colors.text, flex: 1, textAlign: 'center' },
  error: { ...type.small, color: colors.danger },
  empty: { ...type.body, color: colors.textDim, textAlign: 'center' },
  bookmarkRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingHorizontal: space.lg,
  },
  bookmarkLabel: { ...type.body, color: colors.text, flex: 1 },
  bookmarkCount: { ...type.small, color: colors.textDim },
  pressed: { opacity: 0.75 },
});

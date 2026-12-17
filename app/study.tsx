import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/PrimaryButton';
import { StudyFinished } from '@/components/StudyFinished';
import { StudySession } from '@/components/StudySession';
import {
  buildSessionQueue,
  completeReviewCycle,
  getActiveDeckId,
  getRecentConsolidateSessions,
  getSetting,
  listDecks,
  recordConsolidateSession,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import {
  useSessionStore,
  type SessionMode,
  type SessionSource,
} from '@/store/sessionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { colors, space, type, useThemedStyles } from '@/theme';
import { GradientBackground } from '@/components/GradientBackground';
import type { Deck } from '@/types';

type StudyStatus = 'loading' | 'studying' | 'finished' | 'empty' | 'error';

export default function StudyScreen() {
  const { styles } = useThemedStyles(staticStyles);
  const ready = useSettingsStore((state) => state.ready);
  const params = useLocalSearchParams<{ source?: string }>();
  const source: SessionSource =
    params.source === 'review-cycle' ? 'review-cycle' : 'mode';
  const queue = useSessionStore((state) => state.queue);
  const index = useSessionStore((state) => state.index);
  const doneCount = useSessionStore((state) => state.doneCount);
  const correctCount = useSessionStore((state) => state.correctCount);
  const unsavedCount = useSessionStore((state) => state.unsavedCount);
  const start = useSessionStore((state) => state.start);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [status, setStatus] = useState<StudyStatus>('loading');

  const loadSession = useCallback(async () => {
    if (!ready) {
      return;
    }
    setStatus('loading');
    try {
      const [deckRows, deckId, homeMode] = await Promise.all([
        listDecks(),
        getActiveDeckId(),
        getSetting('home_mode'),
      ]);
      setDecks(deckRows);
      const mode: SessionMode =
        source === 'review-cycle' || homeMode === 'consolidate'
          ? 'consolidate'
          : 'learning';
      if (!deckId) {
        start([], { deckId: '', mode, source });
        setStatus('empty');
        return;
      }
      const recentCardIds =
        mode === 'consolidate'
          ? (await getRecentConsolidateSessions()).flat()
          : [];
      const cards = await buildSessionQueue({ mode, deckId, recentCardIds });
      start(cards, { deckId, mode, source });
      setStatus(cards.length === 0 ? 'empty' : 'studying');
    } catch (error: unknown) {
      console.warn('学习队列读取失败', error);
      setStatus('error');
    }
  }, [ready, source, start]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  function handleFinish() {
    const state = useSessionStore.getState();
    if (state.doneCount >= 1) {
      if (state.mode === 'consolidate') {
        void recordConsolidateSession(state.queue.map((card) => card.id)).catch(
          (error: unknown) => {
            console.warn('巩固会话记录失败', error);
          },
        );
      }
      // 只有从复习日横幅进入并完成的那一轮才推进周期。
      if (state.source === 'review-cycle') {
        void completeReviewCycle().catch((error: unknown) => {
          console.warn('复习周期记录失败', error);
        });
      }
    }
    setStatus('finished');
  }

  if (status === 'finished' || status === 'empty') {
    return (
      <StudyFinished
        correct={correctCount}
        empty={status === 'empty'}
        total={doneCount}
        unsaved={unsavedCount}
        onAgain={() => void loadSession()}
        onHome={() => router.replace('/(tabs)')}
      />
    );
  }

  if (status === 'error') {
    return (
      <SafeAreaView style={styles.safe}>
        <GradientBackground />
        <View style={styles.center}>
          <Text style={styles.error}>{zh.study.loadError}</Text>
          <PrimaryButton
            label={zh.common.retry}
            onPress={() => void loadSession()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const currentCard = queue[index];
  const currentDeck = currentCard
    ? decks.find((deck) => deck.id === currentCard.deckId)
    : undefined;

  if (status === 'loading' || !currentCard || !currentDeck) {
    return (
      <SafeAreaView style={styles.safe}>
        <GradientBackground />
        <View style={styles.center}>
          <Text style={styles.loading}>{zh.study.loading}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <StudySession
      deck={currentDeck}
      onFinish={handleFinish}
      onExit={() => router.back()}
    />
  );
}

const staticStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    padding: space.xl,
  },
  loading: { ...type.body, color: colors.textDim },
  error: { ...type.body, color: colors.danger, textAlign: 'center' },
});

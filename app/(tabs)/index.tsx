import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DeckSelector } from '@/components/DeckSelector';
import { EndSessionSheet } from '@/components/EndSessionSheet';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { ModeSegmentedControl } from '@/components/ModeSegmentedControl';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ReviewCycleBanner } from '@/components/ReviewCycleBanner';
import { Screen } from '@/components/Screen';
import { TodayAssetPanel } from '@/components/TodayAssetPanel';
import {
  getActiveDeckId,
  getLibrarySummary,
  getSetting,
  getTodayStats,
  listDecks,
  setSetting,
  type TodayDashboard,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import { useSettingsStore } from '@/store/settingsStore';
import {
  useSessionStore,
  type SessionMode,
} from '@/store/sessionStore';
import { colors, useThemedStyles } from '@/theme';
import { homeStyles } from '@/components/HomeStyles';
import { formatChineseDate } from '@/utils/date';
import { useRemoteDeckUpdate } from '@/hooks/useRemoteDeckUpdate';
import type { Deck } from '@/types';

type Dashboard = {
  cards: number;
  decks: number;
  stats: TodayDashboard;
};

const EMPTY_STATS: TodayDashboard = {
  deckId: '',
  doneToday: 0,
  targetToday: 0,
  learned: 0,
  mastered: 0,
  newCards: 0,
  due: 0,
  total: 0,
  reviewPrompt: {
    cycleDays: 4,
    completedStudyDays: 0,
    shouldPrompt: false,
    isDueToday: false,
  },
};

export default function TodayScreen() {
  const { styles, colors } = useThemedStyles(homeStyles);
  const ready = useSettingsStore((state) => state.ready);
  const initializationError = useSettingsStore((state) => state.error);
  const initialize = useSettingsStore((state) => state.initialize);
  const remote = useRemoteDeckUpdate(ready);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [mode, setMode] = useState<SessionMode>('learning');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [deckSwitch, setDeckSwitch] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const sessionDoneCount = useSessionStore((state) => state.doneCount);

  const load = useCallback(async () => {
    if (!ready) {
      return;
    }
    setLoadError(false);
    try {
      const [summary, deckId, deckRows, homeMode] = await Promise.all([
        getLibrarySummary(),
        getActiveDeckId(),
        listDecks(),
        getSetting('home_mode'),
      ]);
      const stats = deckId ? await getTodayStats(deckId) : EMPTY_STATS;
      setDashboard({ cards: summary.cards, decks: summary.decks, stats });
      setDecks(deckRows);
      setMode(homeMode === 'consolidate' ? 'consolidate' : 'learning');
    } catch (error: unknown) {
      console.warn('首页数据读取失败', error);
      setLoadError(true);
    }
  }, [ready]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    if (remote.result?.status === 'updated') {
      void load();
    }
  }, [load, remote.result]);

  function retry() {
    setDashboard(null);
    void initialize();
  }

  function handleModeChange(next: SessionMode) {
    setMode(next);
    void setSetting('home_mode', next).catch((error: unknown) => {
      console.warn('模式保存失败', error);
    });
  }

  async function applyDeck(deckId: string) {
    try {
      await setSetting('active_deck_id', deckId);
      await load();
    } catch (error: unknown) {
      console.warn('学科切换失败', error);
      setLoadError(true);
    }
  }

  function handleDeckSelect(deckId: string) {
    if (deckId === dashboard?.stats.deckId) {
      return;
    }
    if (useSessionStore.getState().active) {
      setDeckSwitch(deckId);
      return;
    }
    void applyDeck(deckId);
  }

  function startReviewCycle() {
    void setSetting('home_mode', 'consolidate')
      .then(() => {
        router.push({ pathname: '/study', params: { source: 'review-cycle' } });
      })
      .catch((error: unknown) => {
        console.warn('模式保存失败', error);
      });
  }

  const stats = dashboard?.stats ?? null;
  const cleared = stats !== null && stats.targetToday <= stats.doneToday;
  const consolidateBlocked = mode === 'consolidate' && stats?.learned === 0;
  const showReviewBanner =
    (stats?.reviewPrompt.shouldPrompt ?? false) && !bannerDismissed;

  return (
    <Screen>
      {remote.result?.status === 'updated' ? (
        <View style={styles.updateBanner}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/deck-update')}
            style={styles.updateCopy}
          >
            <Text style={styles.updateText}>
              {zh.today.deckUpdated(remote.result.added)}
            </Text>
          </Pressable>
          <Pressable accessibilityLabel={zh.common.dismiss} onPress={remote.dismiss}>
            <Ionicons color={colors.textDim} name="close" size={18} />
          </Pressable>
        </View>
      ) : null}
      <View style={styles.headerTop}>
        <ModeSegmentedControl mode={mode} onChange={handleModeChange} />
        <DeckSelector
          activeDeckId={stats?.deckId ?? ''}
          decks={decks}
          onSelect={handleDeckSelect}
        />
      </View>
      <View style={styles.header}>
        <View style={styles.brandWrap}>
          <Text style={styles.eyebrow}>{zh.today.eyebrow}</Text>
          <Text style={styles.brand}>{zh.today.title}</Text>
        </View>
        <Text style={styles.date}>{formatChineseDate()}</Text>
      </View>
      {showReviewBanner ? (
        <View style={styles.bannerWrap}>
          <ReviewCycleBanner
            onLater={() => setBannerDismissed(true)}
            onStart={startReviewCycle}
          />
        </View>
      ) : null}

      {!dashboard || !stats ? (
        loadError || initializationError ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={retry}
            style={styles.centered}
          >
            <Text style={styles.error}>{zh.today.loadError}</Text>
          </Pressable>
        ) : (
          <LoadingSkeleton />
        )
      ) : (
        <>
          <TodayAssetPanel cleared={cleared} stats={stats} />
          <View style={styles.footer}>
            <PrimaryButton
              label={stats.doneToday > 0 ? zh.today.resume : zh.today.start}
              disabled={
                dashboard.cards === 0 ||
                (stats.newCards === 0 && stats.due === 0) ||
                consolidateBlocked
              }
              onPress={() => router.push('/study')}
            />
            {consolidateBlocked ? (
              <Text style={styles.consolidateHint}>
                {zh.today.consolidateEmpty}
              </Text>
            ) : null}
            <Text style={styles.library}>
              {zh.today.library(dashboard.cards, dashboard.decks)}
            </Text>
          </View>
        </>
      )}
      <EndSessionSheet
        doneCount={sessionDoneCount}
        visible={deckSwitch !== null}
        onEnd={() => {
          const deckId = deckSwitch;
          setDeckSwitch(null);
          useSessionStore.getState().end();
          if (deckId) {
            void applyDeck(deckId);
          }
        }}
        onKeepLearning={() => setDeckSwitch(null)}
      />
    </Screen>
  );
}

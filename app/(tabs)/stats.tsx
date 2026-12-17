import { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { BarChart } from '@/components/BarChart';
import { DeckAccuracySection } from '@/components/DeckAccuracySection';
import { Heatmap } from '@/components/Heatmap';
import { MasteryOverview } from '@/components/MasteryOverview';
import { RetentionSection } from '@/components/RetentionSection';
import { ReviewPressure, type DueSummary } from '@/components/ReviewPressure';
import { Screen } from '@/components/Screen';
import {
  getActiveDeckId,
  getDailySeries,
  getDeckAccuracy,
  getDeckLearningProgress,
  getRetentionStates,
  getStatsOverview,
  getUnsupportedCardCount,
  getWrongCards,
  getNextDueSummary,
  type DeckAccuracy,
  type DeckLearningProgress,
  type StatsOverview,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import {
  averageRetentionCurves,
  buildRetentionCurve,
  type RetentionPoint,
} from '@/srs/retention';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';
import type { DailyStat } from '@/types';

type StatsData = {
  overview: StatsOverview;
  daily: DailyStat[];
  decks: DeckAccuracy[];
  wrongCount: number;
  unsupportedCount: number;
  progress: DeckLearningProgress | null;
  dueSummary: DueSummary | null;
  retentionPoints: RetentionPoint[];
  retentionAverage: number | null;
};

export default function StatsScreen() {
  const { styles } = useThemedStyles(staticStyles);
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const deckId = await getActiveDeckId();
      const [overview, daily, decks, wrong, unsupportedCount] =
        await Promise.all([
          getStatsOverview(),
          getDailySeries(35),
          getDeckAccuracy(),
          getWrongCards(999),
          getUnsupportedCardCount(),
        ]);
      let progress: DeckLearningProgress | null = null;
      let dueSummary: DueSummary | null = null;
      let retentionPoints: RetentionPoint[] = [];
      let retentionAverage: number | null = null;
      if (deckId) {
        const [deckProgress, summary, states] = await Promise.all([
          getDeckLearningProgress(deckId),
          getNextDueSummary(deckId),
          getRetentionStates(deckId),
        ]);
        progress = deckProgress;
        dueSummary = summary;
        const now = new Date();
        const curves = states
          .map((state) => buildRetentionCurve({ now, ...state }))
          .filter((curve) => curve.length > 0);
        retentionPoints = averageRetentionCurves(curves);
        retentionAverage = retentionPoints[0]?.predicted ?? null;
      }
      setData({
        overview,
        daily,
        decks,
        wrongCount: wrong.length,
        unsupportedCount,
        progress,
        dueSummary,
        retentionPoints,
        retentionAverage,
      });
    } catch (error: unknown) {
      console.warn('统计数据读取失败', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const overview = data?.overview;
  const accuracyPercent =
    overview?.hasData ? `${Math.round(overview.accuracy * 100)}%` : '--';
  const streakColor =
    (overview?.streak ?? 0) >= 3 ? colors.warning : colors.text;
  const accuracyColor =
    overview?.hasData && overview.accuracy < 0.6
      ? colors.danger
      : colors.text;

  return (
    <Screen padded={false}>
      {loading && data ? <View style={styles.loadingLine} /> : null}
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{zh.stats.title}</Text>
        {failed && !data ? (
          <Pressable onPress={() => void load()} style={styles.errorBox}>
            <Text style={styles.error}>{zh.stats.loadError}</Text>
          </Pressable>
        ) : null}

        <View style={styles.overview}>
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: streakColor }]}>
              {overview?.hasData ? overview.streak : '--'}
            </Text>
            <Text style={styles.metricLabel}>{zh.stats.streak}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <Text style={styles.metricValue}>
              {overview?.hasData ? overview.total : '--'}
            </Text>
            <Text style={styles.metricLabel}>{zh.stats.total}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <Text style={[styles.metricValue, { color: accuracyColor }]}>
              {accuracyPercent}
            </Text>
            <Text style={styles.metricLabel}>{zh.stats.accuracy}</Text>
          </View>
        </View>

        <MasteryOverview progress={data?.progress ?? null} />
        <ReviewPressure summary={data?.dueSummary ?? null} />
        <RetentionSection
          averageNow={data?.retentionAverage ?? null}
          points={data?.retentionPoints ?? []}
        />

        <View style={styles.section}>
          <Heatmap data={data?.daily ?? []} />
        </View>
        <View style={styles.section}>
          <BarChart data={data?.daily ?? []} />
        </View>
        <DeckAccuracySection decks={data?.decks ?? []} />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/wrong')}
          style={styles.wrongRow}
        >
          <Text style={styles.wrongTitle}>{zh.stats.wrongBook}</Text>
          <Text style={styles.wrongCount}>
            {zh.stats.wrongCount(data?.wrongCount ?? 0)}
          </Text>
          <Ionicons color={colors.textMute} name="chevron-forward" size={18} />
        </Pressable>
        {data?.unsupportedCount ? (
          <Text style={styles.unsupported}>
            {zh.stats.unsupported(data.unsupportedCount)}
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const staticStyles = StyleSheet.create({
  loadingLine: {
    height: 2,
    backgroundColor: colors.primary,
    width: '45%',
  },
  content: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xxxl,
    gap: space.lg,
  },
  title: { ...type.title, color: colors.text, paddingTop: space.xl },
  overview: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: stroke.hair,
    borderRadius: radius.md,
  },
  metric: { flex: 1, alignItems: 'center', gap: space.xs },
  metricValue: { ...type.display, color: colors.text },
  metricLabel: { ...type.micro, color: colors.textMute, letterSpacing: 1 },
  divider: { width: stroke.hair, height: 42, backgroundColor: colors.border },
  section: {
    padding: space.lg,
    backgroundColor: colors.surface,
    borderWidth: stroke.hair,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  wrongRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: stroke.hair,
    borderBottomColor: colors.border,
  },
  wrongTitle: { ...type.small, color: colors.text, flex: 1 },
  wrongCount: { ...type.small, color: colors.textDim },
  errorBox: {
    padding: space.md,
    borderWidth: stroke.hair,
    borderColor: colors.danger,
    borderRadius: radius.sm,
  },
  error: { ...type.caption, color: colors.danger },
  unsupported: { ...type.caption, color: colors.warning },
});

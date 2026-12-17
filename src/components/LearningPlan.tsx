import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DeckLearningProgress } from '@/db/repository';
import { zh } from '@/i18n/zh';
import { colors, radius, space, type, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';
import { DeckCover } from './DeckCover';

type LearningPlanProps = {
  deck: Deck;
  progress: DeckLearningProgress | null;
  newLimit: number;
  onAdjust: () => void;
  onSwitch: () => void;
};

export function LearningPlan({
  deck,
  progress,
  newLimit,
  onAdjust,
  onSwitch,
}: LearningPlanProps) {
  const { styles } = useThemedStyles(staticStyles);
  const learned = progress?.learned ?? 0;
  const total = progress?.total ?? 0;
  const ratio = total > 0 ? Math.min(learned / total, 1) : 0;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{zh.me.plan}</Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onSwitch} style={styles.action}>
          <Text style={styles.actionText}>{zh.me.switchDeck}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <View style={styles.main}>
          <DeckCover deck={deck} />
          <View style={styles.info}>
            <Text style={styles.name}>{deck.name}</Text>
            <Text style={styles.progress}>{zh.me.planProgress(learned, total)}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
            </View>
          </View>
        </View>
        <View style={styles.footer}>
          <Text style={styles.limit}>{zh.me.dailyNewValue(newLimit)}</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onAdjust} style={styles.action}>
            <Text style={styles.actionText}>{zh.me.adjust}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  section: { gap: space.sm },
  sectionHeader: { minHeight: 44, flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { ...type.title, color: colors.text, flex: 1 },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm },
  actionText: { ...type.small, color: colors.primary },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.lg },
  main: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  info: { flex: 1, gap: space.md },
  name: { ...type.title, color: colors.text },
  progress: { ...type.body, color: colors.textDim },
  track: { height: 5, backgroundColor: colors.surfaceHigh, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 5, backgroundColor: colors.primary, borderRadius: radius.pill },
  footer: { minHeight: 48, flexDirection: 'row', alignItems: 'center', marginTop: space.sm },
  limit: { ...type.small, color: colors.textDim, flex: 1 },
});

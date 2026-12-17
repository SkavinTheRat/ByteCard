import { StyleSheet, Text, View } from 'react-native';
import { StackedProgressBar } from '@/components/StackedProgressBar';
import { zh } from '@/i18n/zh';
import type { DeckLearningProgress } from '@/db/repository';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';

type MasteryOverviewProps = {
  progress: DeckLearningProgress | null;
};

export function MasteryOverview({ progress }: MasteryOverviewProps) {
  const { styles } = useThemedStyles(staticStyles);
  const masteryPercent = progress
    ? Math.round(progress.masteryPercent * 100)
    : null;
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{zh.stats.masteryTitle}</Text>
        <Text style={styles.rate}>
          {masteryPercent === null ? '--' : zh.stats.masteryRate(masteryPercent)}
        </Text>
      </View>
      <View style={styles.countRow}>
        <Text style={styles.countText}>
          {progress ? zh.stats.masteryLearned(progress.learned, progress.total) : '--'}
        </Text>
        <Text style={styles.countText}>
          {progress ? zh.stats.masteryMastered(progress.mastered) : '--'}
        </Text>
      </View>
      <StackedProgressBar
        segments={[
          { value: progress?.mastered ?? 0, color: colors.success },
          {
            value: (progress?.learned ?? 0) - (progress?.mastered ?? 0),
            color: colors.warning,
          },
          {
            value: (progress?.total ?? 0) - (progress?.learned ?? 0),
            color: colors.border,
          },
        ]}
      />
    </View>
  );
}

const staticStyles = StyleSheet.create({
  section: {
    padding: space.lg,
    gap: space.md,
    backgroundColor: colors.surface,
    borderWidth: stroke.hair,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  headerRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { ...type.small, color: colors.text },
  rate: { ...type.micro, color: colors.success },
  countRow: {
    minHeight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countText: { ...type.micro, color: colors.textDim },
});

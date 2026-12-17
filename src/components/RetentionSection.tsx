import { StyleSheet, Text, View } from 'react-native';
import { RetentionCurve } from '@/components/RetentionCurve';
import { zh } from '@/i18n/zh';
import type { RetentionPoint } from '@/srs/retention';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';

type RetentionSectionProps = {
  points: RetentionPoint[];
  averageNow: number | null;
};

export function RetentionSection({ points, averageNow }: RetentionSectionProps) {
  const { styles } = useThemedStyles(staticStyles);
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{zh.stats.retentionTitle}</Text>
        {averageNow !== null ? (
          <Text style={styles.average}>
            {zh.stats.retentionAverage(Math.round(averageNow * 100))}
          </Text>
        ) : null}
      </View>
      <RetentionCurve points={points} />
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
  average: { ...type.micro, color: colors.primary },
});

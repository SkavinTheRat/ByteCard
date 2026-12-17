import { StyleSheet, Text, View } from 'react-native';
import { zh } from '@/i18n/zh';
import { colors, fonts, radius, space, stroke, type, useThemedStyles } from '@/theme';

export type DueSummary = {
  tomorrow: number;
  threeDays: number;
  sevenDays: number;
  fourteenDays: number;
};

type ReviewPressureProps = {
  summary: DueSummary | null;
};

export function ReviewPressure({ summary }: ReviewPressureProps) {
  const { styles } = useThemedStyles(staticStyles);
  const buckets: ReadonlyArray<{ label: string; value: number | null }> = [
    { label: zh.stats.pressureTomorrow, value: summary?.tomorrow ?? null },
    { label: zh.stats.pressureIn3, value: summary?.threeDays ?? null },
    { label: zh.stats.pressureIn7, value: summary?.sevenDays ?? null },
    { label: zh.stats.pressureIn14, value: summary?.fourteenDays ?? null },
  ];
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{zh.stats.pressureTitle}</Text>
      <View style={styles.bucketRow}>
        {buckets.map((bucket) => (
          <View key={bucket.label} style={styles.bucket}>
            <Text style={styles.bucketValue}>
              {bucket.value === null ? '--' : bucket.value}
            </Text>
            <Text style={styles.bucketLabel}>{bucket.label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.note}>{zh.stats.pressureNote}</Text>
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
  sectionTitle: { ...type.small, color: colors.text },
  bucketRow: { flexDirection: 'row' },
  bucket: { flex: 1, alignItems: 'center', gap: space.xs, minHeight: 44 },
  bucketValue: { ...type.title, color: colors.text, fontFamily: fonts.monoBold },
  bucketLabel: { ...type.micro, color: colors.textMute },
  note: { ...type.micro, color: colors.textMute },
});

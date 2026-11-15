import { StyleSheet, Text, View } from 'react-native';
import { ProgressRing } from '@/components/ProgressRing';
import { StackedProgressBar } from '@/components/StackedProgressBar';
import type { TodayDashboard } from '@/db/repository';
import { zh } from '@/i18n/zh';
import { colors, fonts, space, type } from '@/theme';

type TodayAssetPanelProps = {
  stats: TodayDashboard;
  cleared: boolean;
};

export function TodayAssetPanel({ stats, cleared }: TodayAssetPanelProps) {
  return (
    <View style={styles.center}>
      <ProgressRing done={stats.doneToday} target={stats.targetToday} />
      <Text style={styles.subtitle}>
        {cleared ? zh.today.cleared : zh.today.subtitle}
      </Text>
      <View style={styles.assetLines}>
        <Text style={styles.assetLine}>
          <Text style={styles.assetLabel}>{zh.today.learnedLabel}</Text>
          <Text style={styles.assetValue}>
            {' '}
            {stats.learned}/{stats.total}
          </Text>
          <Text style={styles.assetLabel}> · {zh.today.masteredLabel}</Text>
          <Text style={styles.assetValue}> {stats.mastered}</Text>
        </Text>
        <Text style={styles.assetLine}>
          <Text style={styles.assetLabel}>{zh.today.pendingLabel}</Text>
          <Text style={styles.assetValue}> {stats.newCards}</Text>
          <Text style={styles.assetLabel}> · {zh.today.dueLabel}</Text>
          <Text style={styles.assetValue}> {stats.due}</Text>
        </Text>
      </View>
      <View style={styles.assetBarWrap}>
        <StackedProgressBar
          height={4}
          segments={[
            { value: stats.mastered, color: colors.success },
            { value: stats.learned - stats.mastered, color: colors.warning },
            { value: stats.total - stats.learned, color: colors.border },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  subtitle: { ...type.small, color: colors.textDim },
  assetLines: { minHeight: 44, alignItems: 'center', gap: space.xs },
  assetLine: { ...type.micro, color: colors.textDim },
  assetLabel: { ...type.micro, color: colors.textDim },
  assetValue: { ...type.small, color: colors.text, fontFamily: fonts.mono },
  assetBarWrap: { alignSelf: 'stretch', marginHorizontal: space.xxl },
});

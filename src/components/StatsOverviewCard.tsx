import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getStatsOverview, type StatsOverview } from '@/db/repository';
import { zh } from '@/i18n/zh';
import { colors, radius, space, type, useThemedStyles } from '@/theme';

export function StatsOverviewCard() {
  const { styles } = useThemedStyles(staticStyles);
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getStatsOverview()
        .then((value) => {
          setStats(value);
          setFailed(false);
        })
        .catch((error: unknown) => {
          console.warn('统计概览读取失败', error);
          setFailed(true);
        });
    }, []),
  );

  const values = stats?.hasData
    ? [String(stats.streak), String(stats.total), `${Math.round(stats.accuracy * 100)}%`]
    : [zh.me.noData, zh.me.noData, zh.me.noData];
  const labels = [zh.stats.streak, zh.stats.total, zh.stats.accuracy];
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{zh.me.statsOverview}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(tabs)/stats')}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        {labels.map((label, index) => (
          <View key={label} style={[styles.metric, index > 0 && styles.metricBorder]}>
            <Text style={styles.value}>{values[index]}</Text>
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </Pressable>
      {failed ? <Text style={styles.error}>{zh.stats.loadError}</Text> : null}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  section: { gap: space.sm },
  title: { ...type.title, color: colors.text },
  card: {
    minHeight: 112,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingVertical: space.lg,
  },
  metric: { flex: 1, alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  metricBorder: { borderLeftWidth: 1, borderLeftColor: colors.border },
  value: { ...type.display, color: colors.text },
  label: { ...type.caption, color: colors.textDim, textAlign: 'center' },
  error: { ...type.caption, color: colors.danger },
  pressed: { opacity: 0.78 },
});

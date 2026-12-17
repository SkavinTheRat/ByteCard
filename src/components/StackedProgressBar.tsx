import { StyleSheet, View } from 'react-native';
import { colors, useThemedStyles } from '@/theme';

export type ProgressSegment = {
  value: number;
  color: string;
};

type StackedProgressBarProps = {
  segments: ReadonlyArray<ProgressSegment>;
  height?: number;
};

export function StackedProgressBar({
  segments,
  height = 8,
}: StackedProgressBarProps) {
  const { styles } = useThemedStyles(staticStyles);
  const total = segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);
  return (
    <View
      accessibilityRole="progressbar"
      style={[styles.track, { height, borderRadius: height / 2 }]}
    >
      {total > 0
        ? segments.map((segment, index) => (
            <View
              key={index}
              style={{
                flexGrow: Math.max(0, segment.value),
                backgroundColor: segment.color,
              }}
            />
          ))
        : null}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
});

import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { zh } from '@/i18n/zh';
import { colors, type, useThemedStyles } from '@/theme';

type ProgressRingProps = {
  done: number;
  target: number;
  cleared?: boolean;
  size?: number;
};

export function ProgressRing({
  done,
  target,
  cleared = false,
  size = 168,
}: ProgressRingProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = target > 0 ? Math.min(done / target, 1) : cleared ? 1 : 0;
  const ringColor = cleared ? colors.success : colors.primary;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <Svg height={size} width={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
          stroke={ringColor}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - progress)}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
        />
      </Svg>
      <View style={styles.center}>
        {cleared ? (
          <>
            <Ionicons color={colors.success} name="checkmark" size={40} />
            <Text style={styles.caption}>{zh.today.ringCleared(done)}</Text>
          </>
        ) : (
          <>
            <Text style={styles.done}>{done}</Text>
            <Text style={styles.caption}>{zh.today.ringDone}</Text>
          </>
        )}
      </View>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  svg: { position: 'absolute' },
  center: { alignItems: 'center' },
  done: { ...type.display, color: colors.primary },
  caption: { ...type.micro, color: colors.textMute },
});

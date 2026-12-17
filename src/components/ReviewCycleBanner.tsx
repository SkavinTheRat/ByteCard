import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { zh } from '@/i18n/zh';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';

type ReviewCycleBannerProps = {
  onStart: () => void;
  onLater: () => void;
};

export function ReviewCycleBanner({ onStart, onLater }: ReviewCycleBannerProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  return (
    <View style={styles.banner} testID="review-cycle-banner">
      <Ionicons color={colors.warning} name="calendar-outline" size={18} />
      <Text style={styles.text}>{zh.today.reviewBanner}</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onStart}
          style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}
        >
          <Text style={styles.startText}>{zh.today.reviewStart}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onLater}>
          <Text style={styles.laterText}>{zh.today.reviewLater}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  banner: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
    borderWidth: stroke.hair,
    borderRadius: radius.sm,
  },
  text: { ...type.caption, color: colors.text, flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  startButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    backgroundColor: colors.warning,
    borderRadius: radius.sm,
  },
  startText: { ...type.small, color: colors.bg, fontWeight: '600' },
  laterText: { ...type.small, color: colors.textDim },
  pressed: { opacity: 0.82 },
});

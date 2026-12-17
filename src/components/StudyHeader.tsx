import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { Deck } from '@/types';
import { zh } from '@/i18n/zh';
import { space, stroke, type, useTheme } from '@/theme';

type StudyHeaderProps = {
  deck: Deck;
  done: number;
  remaining: number;
  previousDisabled: boolean;
  marked: boolean;
  onPrevious: () => void;
  onToggleBookmark: () => void;
  onClose: () => void;
};

export function StudyHeader({
  deck,
  done,
  remaining,
  previousDisabled,
  marked,
  onPrevious,
  onToggleBookmark,
  onClose,
}: StudyHeaderProps) {
  const total = done + remaining;
  const { colors, fonts } = useTheme();
  const progress = useSharedValue(total > 0 ? done / total : 0);
  useEffect(() => {
    progress.value = withTiming(total > 0 ? done / total : 0, {
      duration: 220,
    });
  }, [done, progress, total]);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Pressable
          accessibilityLabel={zh.common.close}
          accessibilityRole="button"
          hitSlop={8}
          onPress={onClose}
          style={styles.close}
        >
          <Ionicons color={colors.textDim} name="chevron-back" size={20} />
        </Pressable>
        <Text
          accessibilityLabel={`${deck.name}，${zh.study.progressLabel(done, remaining)}`}
          style={[
            styles.counter,
            { color: colors.textDim, fontFamily: fonts.displayLatin },
          ]}
        >
          {zh.study.remainingProgress(done, remaining)}
        </Text>
        <View style={styles.spacer} />
        <Pressable
          accessibilityLabel={zh.study.previous}
          accessibilityRole="button"
          accessibilityState={{ disabled: previousDisabled }}
          disabled={previousDisabled}
          hitSlop={8}
          onPress={onPrevious}
          style={[styles.action, previousDisabled && styles.actionDisabled]}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M9 7 4 12l5 5M5 12h8a6 6 0 0 1 6 6"
              stroke={colors.textDim}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>
        <Pressable
          accessibilityLabel={marked ? zh.study.unmark : zh.study.mark}
          accessibilityRole="button"
          accessibilityState={{ selected: marked }}
          hitSlop={8}
          onPress={onToggleBookmark}
          style={styles.action}
        >
          <Ionicons
            color={marked ? colors.primary : colors.textDim}
            name={marked ? 'star' : 'star-outline'}
            size={20}
          />
        </Pressable>
      </View>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[styles.fill, progressStyle, { backgroundColor: colors.primary }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space.sm },
  row: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  spacer: { flex: 1 },
  action: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionDisabled: { opacity: 0.35 },
  counter: { ...type.card },
  close: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -space.sm,
  },
  track: {
    height: 1,
    overflow: 'hidden',
  },
  fill: { height: stroke.thick },
});

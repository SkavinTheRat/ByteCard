import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { zh } from '@/i18n/zh';
import type { SessionMode } from '@/store/sessionStore';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';

type ModeSegmentedControlProps = {
  mode: SessionMode;
  onChange: (mode: SessionMode) => void;
};

const INDICATOR_INSET = 3;

export function ModeSegmentedControl({
  mode,
  onChange,
}: ModeSegmentedControlProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = useSharedValue(mode === 'consolidate' ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(mode === 'consolidate' ? 1 : 0, {
      duration: 200,
    });
  }, [mode, progress]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value * trackWidth) / 2 }],
  }));

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .onEnd((event) => {
      if (event.translationX > 24 && mode === 'learning') {
        runOnJS(onChange)('consolidate');
      } else if (event.translationX < -24 && mode === 'consolidate') {
        runOnJS(onChange)('learning');
      }
    });

  function onLayout(event: LayoutChangeEvent) {
    setTrackWidth(event.nativeEvent.layout.width);
  }

  const segmentWidth = trackWidth / 2;

  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityRole="tablist"
        collapsable={false}
        onLayout={onLayout}
        style={styles.track}
      >
        {trackWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              { width: segmentWidth - INDICATOR_INSET },
              indicatorStyle,
            ]}
          />
        ) : null}
        <Pressable
          accessibilityLabel={zh.today.modeLearning}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === 'learning' }}
          onPress={() => onChange('learning')}
          style={styles.segment}
        >
          <Ionicons
            color={mode === 'learning' ? colors.primary : colors.textDim}
            name="library-outline"
            size={15}
          />
          <Text
            style={[
              styles.label,
              mode === 'learning' ? styles.labelActive : null,
            ]}
          >
            {zh.today.modeLearning}
          </Text>
        </Pressable>
        <Pressable
          accessibilityLabel={zh.today.modeConsolidate}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === 'consolidate' }}
          onPress={() => onChange('consolidate')}
          style={styles.segment}
        >
          <Ionicons
            color={mode === 'consolidate' ? colors.primary : colors.textDim}
            name="refresh-outline"
            size={15}
          />
          <Text
            style={[
              styles.label,
              mode === 'consolidate' ? styles.labelActive : null,
            ]}
          >
            {zh.today.modeConsolidate}
          </Text>
        </Pressable>
      </View>
    </GestureDetector>
  );
}

const staticStyles = StyleSheet.create({
  track: {
    width: 168,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: stroke.hair,
    borderRadius: radius.pill,
  },
  indicator: {
    position: 'absolute',
    left: INDICATOR_INSET,
    top: INDICATOR_INSET,
    bottom: INDICATOR_INSET,
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: stroke.hair,
    borderRadius: radius.pill,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  label: { ...type.small, color: colors.textDim },
  labelActive: { color: colors.text },
});

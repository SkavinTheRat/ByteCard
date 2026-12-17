import { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { zh } from '@/i18n/zh';
import { radius, space, type, useTheme } from '@/theme';

export type OptionState =
  | 'default'
  | 'selected'
  | 'correct'
  | 'wrong'
  | 'missed'
  | 'dimmed';

type OptionButtonProps = {
  index: number;
  label: string;
  state: OptionState;
  variant: 'single' | 'multi';
  onPress: () => void;
};

function stateLabel(state: OptionState, variant: 'single' | 'multi'): string {
  if (state === 'correct') return zh.option.correct;
  if (state === 'wrong') return zh.option.wrong;
  if (state === 'missed') return zh.option.missed;
  if (state === 'dimmed') return zh.option.unavailable;
  if (variant === 'multi') {
    return state === 'selected' ? zh.option.selected : zh.option.notSelected;
  }
  return '';
}

export const OptionButton = memo(function OptionButton({
  index,
  label,
  state,
  variant,
  onPress,
}: OptionButtonProps) {
  const { colors } = useTheme();
  const stateColors: Record<OptionState, { backgroundColor: string; color: string }> = {
    default: { backgroundColor: colors.optionDefault, color: colors.text },
    selected: { backgroundColor: colors.optionSelected, color: colors.optionSelectedText },
    correct: { backgroundColor: colors.optionSelected, color: colors.optionSelectedText },
    wrong: { backgroundColor: colors.optionWrong, color: colors.optionWrongText },
    missed: { backgroundColor: colors.optionSelected, color: colors.optionSelectedText },
    dimmed: { backgroundColor: colors.optionDefault, color: colors.textDim },
  };
  const palette = stateColors[state];
  const answered = ['correct', 'wrong', 'missed', 'dimmed'].includes(state);
  const status = stateLabel(state, variant);
  return (
    <Pressable
      accessibilityLabel={`${zh.option.label(index)}：${label}${status ? `，${status}` : ''}`}
      accessibilityRole="button"
      accessibilityState={{
        disabled: answered,
        selected: state === 'selected' || state === 'correct',
      }}
      disabled={answered}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: palette.backgroundColor,
          opacity: state === 'dimmed' ? 0.56 : 1,
        },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, { color: palette.color }]}>{label}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 0,
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.82 },
  label: {
    ...type.body,
    flexShrink: 1,
  },
});

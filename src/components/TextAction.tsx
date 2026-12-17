import { Pressable, StyleSheet, Text, View } from 'react-native';
import { space, type, useTheme } from '@/theme';

type TextActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function TextAction({
  label,
  onPress,
  disabled = false,
}: TextActionProps) {
  const { colors, fonts } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text
        style={[
          styles.label,
          { color: colors.actionText, fontFamily: fonts.displayChinese },
          disabled && { color: colors.textMute },
        ]}
      >
        {label}
      </Text>
      <View
        style={[
          styles.underline,
          { backgroundColor: colors.actionUnderline },
          disabled && { backgroundColor: colors.textMute },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 88,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
  },
  label: {
    ...type.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  underline: {
    width: 16,
    height: 3,
    borderRadius: 2,
  },
  pressed: { opacity: 0.72 },
});

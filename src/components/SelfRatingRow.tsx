import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { zh } from '@/i18n/zh';
import type { SelfRating } from '@/srs/selfAssessment';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';

type SelfRatingRowProps = {
  selected: SelfRating | null;
  disabled?: boolean;
  onSelect: (rating: SelfRating) => void;
};

type RatingOption = {
  value: SelfRating;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  soft: string;
  tone: string;
};

// “不会”用 warning 而非 danger：诚实自评不是系统报错。
const OPTIONS: ReadonlyArray<RatingOption> = [
  {
    value: 'unknown',
    label: zh.selfRating.unknown,
    icon: 'help-circle-outline',
    soft: colors.warningSoft,
    tone: colors.warning,
  },
  {
    value: 'fuzzy',
    label: zh.selfRating.fuzzy,
    icon: 'ellipse-outline',
    soft: colors.primarySoft,
    tone: colors.primary,
  },
  {
    value: 'know',
    label: zh.selfRating.know,
    icon: 'checkmark-circle-outline',
    soft: colors.primarySoft,
    tone: colors.primary,
  },
];

export function SelfRatingRow({ selected, disabled = false, onSelect }: SelfRatingRowProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  return (
    <View style={styles.block} testID="self-rating-row">
      <Text style={styles.title}>{zh.selfRating.title}</Text>
      <View style={styles.row}>
        {OPTIONS.map((option) => {
          const isSelected = selected === option.value;
          const dimmed = selected !== null && !isSelected;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled }}
              disabled={disabled}
              key={option.value}
              onPress={() => onSelect(option.value)}
              style={[
                styles.button,
                isSelected && {
                  backgroundColor: option.soft,
                  borderColor: option.tone,
                },
                dimmed && styles.dimmed,
              ]}
              testID={`self-rating-${option.value}`}
            >
              <Ionicons
                color={isSelected ? option.tone : colors.textDim}
                name={option.icon}
                size={16}
              />
              <Text
                style={[
                  styles.label,
                  { color: isSelected ? colors.text : colors.textDim },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  block: { gap: space.sm },
  title: { ...type.small, color: colors.textDim },
  row: { flexDirection: 'row', gap: space.sm },
  button: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: stroke.hair,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
  },
  dimmed: { opacity: 0.45 },
  label: { ...type.small, fontWeight: '600' },
});

import { Text, View } from 'react-native';
import { zh } from '@/i18n/zh';
import { space, useThemedStyles } from '@/theme';
import { studySessionStyles } from './StudySessionStyles';
import { TextAction } from './TextAction';

type StudyFooterProps = {
  bottom: number;
  last: boolean;
  pending: boolean;
  submitting: boolean;
  onPress: () => void;
};

export function StudyFooter({
  bottom,
  last,
  pending,
  submitting,
  onPress,
}: StudyFooterProps) {
  const { styles, colors } = useThemedStyles(studySessionStyles);
  return (
    <View style={[styles.bottom, { paddingBottom: Math.max(bottom, space.lg) }]}>
      <TextAction
        disabled={pending || submitting}
        label={last ? zh.study.finish : zh.study.next}
        onPress={onPress}
      />
      {pending ? (
        <Text style={[styles.ratingHint, { color: colors.textDim }]}>
          {zh.selfRating.pickFirst}
        </Text>
      ) : null}
    </View>
  );
}

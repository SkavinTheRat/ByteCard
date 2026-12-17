import { StyleSheet } from 'react-native';
import { colors, space, type } from '@/theme';

export const studySessionStyles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  headerWrap: { paddingHorizontal: space.lg, paddingTop: space.sm },
  content: {
    padding: space.lg,
    gap: space.md,
    paddingBottom: space.xxxl,
  },
  bottom: {
    minHeight: 64,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    backgroundColor: 'transparent',
  },
  ratingHint: {
    ...type.micro,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: space.sm,
  },
});

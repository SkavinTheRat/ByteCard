import { StyleSheet } from 'react-native';
import { colors, radius, space, stroke, type } from '@/theme';

export const homeStyles = StyleSheet.create({
  headerTop: {
    paddingTop: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  header: {
    paddingTop: space.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  brandWrap: { flexShrink: 1 },
  eyebrow: { ...type.micro, color: colors.textMute },
  brand: {
    ...type.display,
    color: colors.text,
    letterSpacing: 2,
    marginTop: space.xs,
  },
  date: { ...type.caption, color: colors.textDim, paddingTop: space.sm },
  bannerWrap: { paddingTop: space.md },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { ...type.body, color: colors.danger, textAlign: 'center' },
  footer: { gap: space.md, paddingBottom: space.xl },
  consolidateHint: { ...type.caption, color: colors.warning, textAlign: 'center' },
  library: { ...type.micro, color: colors.textMute, textAlign: 'center' },
  updateBanner: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    borderWidth: stroke.hair,
    borderColor: colors.primaryDim,
    borderRadius: radius.sm,
  },
  updateCopy: { flex: 1 },
  updateText: { ...type.caption, color: colors.primary },
});

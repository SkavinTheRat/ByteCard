import { darkColors } from './themes';

export const colors = darkColors;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_400Regular',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const type = {
  micro: {
    fontSize: 11,
    fontFamily: fonts.mono,
    lineHeight: 15,
    letterSpacing: 0.6,
  },
  caption: {
    fontSize: 12,
    fontFamily: fonts.regular,
    lineHeight: 17,
  },
  small: {
    fontSize: 13,
    fontFamily: fonts.regular,
    lineHeight: 19,
  },
  body: {
    fontSize: 15,
    fontFamily: fonts.regular,
    lineHeight: 23,
  },
  card: {
    fontSize: 17,
    fontFamily: fonts.semibold,
    lineHeight: 26,
  },
  title: {
    fontSize: 20,
    fontFamily: fonts.semibold,
    lineHeight: 28,
  },
  display: {
    fontSize: 28,
    fontFamily: fonts.monoBold,
    lineHeight: 34,
  },
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const stroke = { hair: 1, thin: 1.5, thick: 2 } as const;

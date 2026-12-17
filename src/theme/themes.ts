export type ThemeName = 'dark' | 'light' | 'medieval';

const optionStates = {
  optionSelected: '#ADE9DF',
  optionSelectedText: '#23473F',
  optionWrong: '#F2C4C6',
  optionWrongText: '#643B3E',
} as const;

export const darkColors = {
  bg: '#151311', surface: '#211B18', surfaceAlt: '#2A211C', surfaceHigh: '#352A24',
  border: '#40332B', borderStrong: '#5B473A',
  text: '#F0EBE4', textDim: '#B8AA9B', textMute: '#978879',
  primary: '#D4A373', primaryDim: '#8E6B4E',
  success: '#78BFA3', danger: '#D98C8C', warning: '#D9B36C', info: '#C5A3B8',
  primarySoft: '#D4A3731A', dangerSoft: '#D98C8C1A',
  successSoft: '#78BFA31A', warningSoft: '#D9B36C1A',
  optionDefault: '#2A231F', ...optionStates,
  actionText: '#D4A373', actionUnderline: '#D4A373', backdrop: '#151311F2',
  editor: {
    bg: '#2B2B2B', tab: '#313131', text: '#A9B7C6', keyword: '#CC7832',
    string: '#6A8759', function: '#FFC66D', number: '#C59AAF',
    comment: '#808080', lineNumber: '#606366', guide: '#3B3F41',
  },
  heat: { low: '#5B4030', medium: '#9C704C', high: '#D4A373', max: '#F0D0A5' },
} as const;

type ThemeColors = {
  [K in keyof Omit<typeof darkColors, 'editor' | 'heat'>]: string;
} & {
  editor: Record<keyof typeof darkColors.editor, string>;
  heat: Record<keyof typeof darkColors.heat, string>;
};

export const lightColors = {
  bg: '#F8F1E8', surface: '#FBF8F3', surfaceAlt: '#F1E9E0', surfaceHigh: '#E7DDD2',
  border: '#DCCFC1', borderStrong: '#C3AE9B',
  text: '#332E2A', textDim: '#74675C', textMute: '#7B6E62',
  primary: '#A96846', primaryDim: '#876347',
  success: '#279A7C', danger: '#B4575A', warning: '#9C702D', info: '#77658E',
  primarySoft: '#A968461A', dangerSoft: '#B4575A1A',
  successSoft: '#279A7C1A', warningSoft: '#9C702D1A',
  optionDefault: '#FBF8F3', ...optionStates,
  actionText: '#252323', actionUnderline: '#279A7C', backdrop: '#F8F1E8F2',
  editor: {
    bg: '#F4F0EA', tab: '#E7E0D7', text: '#3E4A43', keyword: '#A24B35',
    string: '#3F7353', function: '#735B9E', number: '#9A5270',
    comment: '#7A746C', lineNumber: '#8D867D', guide: '#D4C9BB',
  },
  heat: { low: '#D9C3AC', medium: '#C28B63', high: '#A96846', max: '#74452E' },
} as const satisfies ThemeColors;

export const medievalColors = {
  bg: '#F5F0E6', surface: '#FBF7ED', surfaceAlt: '#F1E8D8', surfaceHigh: '#E7DDC9',
  border: '#CDBD9F', borderStrong: '#A7874F',
  text: '#3B2E24', textDim: '#74624E', textMute: '#80705C',
  primary: '#833F3B', primaryDim: '#A7874F',
  success: '#667A55', danger: '#9B4A43', warning: '#A7874F', info: '#6E617C',
  primarySoft: '#833F3B1A', dangerSoft: '#9B4A431A',
  successSoft: '#667A551A', warningSoft: '#A7874F1A',
  optionDefault: '#F1E8D8', ...optionStates,
  actionText: '#833F3B', actionUnderline: '#833F3B', backdrop: '#F5F0E6F2',
  editor: {
    bg: '#2B211B', tab: '#3A2C23', text: '#D8C9B6', keyword: '#D38B5F',
    string: '#87966A', function: '#E2B96F', number: '#C59AAF',
    comment: '#968A7B', lineNumber: '#7C6A5C', guide: '#514137',
  },
  heat: { low: '#D8C8A8', medium: '#B79A64', high: '#A7874F', max: '#833F3B' },
} as const satisfies ThemeColors;

export const themes: Record<ThemeName, ThemeColors> = {
  dark: darkColors,
  light: lightColors,
  medieval: medievalColors,
};

export const backgrounds: Record<ThemeName, {
  stops: readonly [string, string, string];
  glow: readonly [string, string, string];
}> = {
  dark: {
    stops: ['#151311', '#1D1917', '#241C1A'],
    glow: ['#4B3528', '#3A2726', '#2C211C'],
  },
  light: {
    stops: ['#F8F1E8', '#F6F1EB', '#EFDCCB'],
    glow: ['#FFFAF2', '#EFD0B8', '#E7DDD2'],
  },
  medieval: {
    stops: ['#F5F0E6', '#FBF7ED', '#E7DDC9'],
    glow: ['#FFFDF6', '#E9DCC1', '#D8C8A8'],
  },
};

export function isThemeName(value: string | null): value is ThemeName {
  return value === 'dark' || value === 'light' || value === 'medieval';
}

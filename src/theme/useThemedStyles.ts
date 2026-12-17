import { useMemo } from 'react';
import { darkColors } from './themes';
import { useTheme } from './useTheme';

const legacyRoles: Record<string, string> = {
  '#0A0D13': 'bg', '#11151E': 'surface', '#161B26': 'surfaceAlt',
  '#1D2431': 'surfaceHigh', '#232A38': 'border', '#313B4F': 'borderStrong',
  '#E8EDF7': 'text', '#9AA5BC': 'textDim', '#5D687D': 'textMute',
  '#22D3EE': 'primary', '#0E7490': 'primaryDim', '#34D399': 'success',
  '#F87171': 'danger', '#FBBF24': 'warning', '#A78BFA': 'info',
  '#22D3EE1A': 'primarySoft', '#F871711A': 'dangerSoft',
  '#34D3991A': 'successSoft', '#FBBF241A': 'warningSoft',
  '#0A0D13F2': 'backdrop', '#67E8F9': 'heat.high', '#A5F3FC': 'heat.max',
};

const roles = { ...legacyRoles };
for (const [role, value] of Object.entries(darkColors)) {
  if (typeof value === 'string') roles[value] = role;
}
for (const [group, values] of Object.entries({ editor: darkColors.editor, heat: darkColors.heat })) {
  for (const [role, value] of Object.entries(values)) roles[value] = `${group}.${role}`;
}
roles[darkColors.primary] = 'primary';
roles[darkColors.primaryDim] = 'primaryDim';

function themedColor(value: string, colors: ReturnType<typeof useTheme>['colors']): string {
  const role = roles[value.toUpperCase()];
  if (!role) return value;
  if (role.startsWith('editor.')) {
    const key = role.slice(7) as keyof typeof colors.editor;
    return colors.editor[key];
  }
  if (role.startsWith('heat.')) {
    const key = role.slice(5) as keyof typeof colors.heat;
    return colors.heat[key];
  }
  const key = role as keyof Omit<typeof colors, 'editor' | 'heat'>;
  return colors[key];
}

function transform(value: unknown, colors: ReturnType<typeof useTheme>['colors']): unknown {
  if (typeof value === 'string') return themedColor(value, colors);
  if (Array.isArray(value)) return value.map((item) => transform(item, colors));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, transform(item, colors)]),
    );
  }
  return value;
}

export function useThemedStyles<T>(styles: T) {
  const theme = useTheme();
  const themed = useMemo(() => transform(styles, theme.colors) as T, [styles, theme.colors]);
  return { ...theme, styles: themed };
}

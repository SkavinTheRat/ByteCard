import { create } from 'zustand';
import { getSetting, setSetting } from '@/db/settingsRepository';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import { fonts } from './tokens';
import { backgrounds, isThemeName, themes, type ThemeName } from './themes';

type ThemeState = {
  name: ThemeName;
  ready: boolean;
  initialize: () => Promise<void>;
  setTheme: (name: ThemeName) => Promise<void>;
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  name: 'dark',
  ready: false,
  initialize: async () => {
    try {
      const saved = await getSetting('appearance_theme');
      set({ name: isThemeName(saved) ? saved : 'dark', ready: true });
    } catch (error: unknown) {
      console.warn('主题读取失败', error);
      set({ name: 'dark', ready: true });
      showToast(zh.theme.loadError);
    }
  },
  setTheme: async (name) => {
    const previous = get().name;
    if (previous === name) return;
    set({ name });
    try {
      await setSetting('appearance_theme', name);
    } catch (error: unknown) {
      console.warn('主题保存失败', error);
      set({ name: previous });
      showToast(zh.theme.saveError);
      throw error;
    }
  },
}));

export function useTheme() {
  const name = useThemeStore((state) => state.name);
  const setTheme = useThemeStore((state) => state.setTheme);
  return {
    name,
    colors: themes[name],
    background: backgrounds[name],
    setTheme,
    fonts: {
      ...fonts,
      displayLatin: name === 'medieval' ? 'PirataOne_400Regular' : fonts.monoBold,
      displayChinese: name === 'medieval' ? 'serif' : fonts.regular,
      body: fonts.regular,
      mono: fonts.mono,
    },
  };
}

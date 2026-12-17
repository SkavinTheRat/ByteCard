/// <reference types="jest" />

jest.mock('@/db/settingsRepository', () => ({
  getSetting: jest.fn(),
  setSetting: jest.fn(),
}));
jest.mock('@/store/toastStore', () => ({ showToast: jest.fn() }));

import { getSetting, setSetting } from '@/db/settingsRepository';
import { showToast } from '@/store/toastStore';
import { isThemeName } from '@/theme/themes';
import { useThemeStore } from '@/theme/useTheme';

const getMock = jest.mocked(getSetting);
const setMock = jest.mocked(setSetting);

beforeEach(() => {
  getMock.mockReset();
  setMock.mockReset();
  jest.mocked(showToast).mockClear();
  useThemeStore.setState({ name: 'dark', ready: false });
});

describe('主题设置', () => {
  it('非法值回退深色，合法值持久化且不重建设置状态', async () => {
    expect(isThemeName('blue')).toBe(false);
    expect(isThemeName('medieval')).toBe(true);
    getMock.mockResolvedValue('light');
    await useThemeStore.getState().initialize();
    expect(useThemeStore.getState().name).toBe('light');

    setMock.mockResolvedValue(undefined);
    await useThemeStore.getState().setTheme('medieval');
    expect(useThemeStore.getState().name).toBe('medieval');
    expect(setMock).toHaveBeenCalledWith('appearance_theme', 'medieval');
    expect(useThemeStore.getState().ready).toBe(true);
  });

  it('保存失败回滚主题并提示', async () => {
    useThemeStore.setState({ name: 'light', ready: true });
    setMock.mockRejectedValue(new Error('disk full'));
    await expect(useThemeStore.getState().setTheme('medieval')).rejects.toThrow(
      'disk full',
    );
    expect(useThemeStore.getState().name).toBe('light');
    expect(showToast).toHaveBeenCalled();
  });
});

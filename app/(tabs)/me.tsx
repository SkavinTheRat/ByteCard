import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { MyLearningHome } from '@/components/MyLearningHome';
import { MePreferences } from '@/components/MePreferences';
import {
  buildLimitSelector,
  type LimitSelector,
} from '@/components/MeLearningSettings';
import { MeScreenSheets } from '@/components/MeScreenSheets';
import {
  advanceAllDueByOneDay,
  clearAICache,
  getLibrarySummary,
  getAIGenerationUsage,
  getSetting,
  listDecks,
  resetProgress,
  setSetting,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { Deck } from '@/types';
import { parseEnabledDecks, parseLearnedDecks } from '@/utils/settings';
import { disableDailyReminder, enableDailyReminder } from '@/notifications/reminder';

export default function MeScreen() {
  const ready = useSettingsStore((state) => state.ready);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [learned, setLearned] = useState<Set<string>>(new Set());
  const [newLimit, setNewLimit] = useState(15);
  const [reviewLimit, setReviewLimit] = useState(80);
  const [reviewCycleDays, setReviewCycleDays] = useState(4);
  const [summary, setSummary] = useState({ cards: 0, decks: 0 });
  const [selector, setSelector] = useState<LimitSelector | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [permissionOpen, setPermissionOpen] = useState(false);
  const [reminderGuideOpen, setReminderGuideOpen] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('20:30');
  const [failed, setFailed] = useState(false);
  const [aiGeneration, setAIGeneration] = useState('0/10');

  const load = useCallback(async () => {
    if (!ready) {
      return;
    }
    setFailed(false);
    try {
      const [deckRows, library, newValue, reviewValue, cycleValue, enabledValue,
        learnedValue, reminderValue, reminderTimeValue, generation] = await Promise.all([
          listDecks(),
          getLibrarySummary(),
          getSetting('daily_new_limit'),
          getSetting('daily_review_limit'),
          getSetting('review_cycle_days'),
          getSetting('enabled_decks'),
          getSetting('learned_decks'),
          getSetting('reminder_enabled'),
          getSetting('reminder_time'),
          getAIGenerationUsage(),
        ]);
      setDecks(deckRows);
      setSummary(library);
      setNewLimit(Number(newValue ?? 15));
      setReviewLimit(Number(reviewValue ?? 80));
      setReviewCycleDays(Number(cycleValue) === 3 ? 3 : 4);
      setEnabled(parseEnabledDecks(enabledValue));
      setLearned(parseLearnedDecks(learnedValue));
      setReminderEnabled(reminderValue === 'true');
      setReminderTime(reminderTimeValue ?? '20:30');
      setAIGeneration(`${generation.used}/${generation.limit}`);
    } catch (error: unknown) {
      console.warn('设置读取失败', error);
      setFailed(true);
    }
  }, [ready]);

  useFocusEffect(useCallback(() => void load(), [load]));

  async function saveLimit(key: LimitSelector['key'], value: number) {
    try {
      await setSetting(key, String(value));
      if (key === 'daily_new_limit') {
        setNewLimit(value);
      } else if (key === 'daily_review_limit') {
        setReviewLimit(value);
      } else {
        setReviewCycleDays(value === 3 ? 3 : 4);
      }
      setSelector(null);
      showToast(zh.me.saved);
    } catch (error: unknown) {
      console.warn('设置保存失败', error);
      showToast(zh.me.loadError);
    }
  }

  async function toggleDeck(id: string, value: boolean) {
    const previous = enabled;
    const next = new Set(enabled);
    if (value) {
      next.add(id);
    } else {
      next.delete(id);
    }
    setEnabled(next);
    try {
      await setSetting('enabled_decks', JSON.stringify([...next]));
    } catch (error: unknown) {
      console.warn('学科设置保存失败', error);
      setEnabled(previous);
      showToast(zh.me.loadError);
    }
  }

  async function toggleLearned(id: string, value: boolean) {
    const previous = learned;
    const next = new Set(learned);
    if (value) {
      next.add(id);
    } else {
      next.delete(id);
    }
    setLearned(next);
    try {
      await setSetting('learned_decks', JSON.stringify([...next]));
    } catch (error: unknown) {
      console.warn('学会标记保存失败', error);
      setLearned(previous);
      showToast(zh.me.loadError);
    }
  }

  async function doReset() {
    try {
      await resetProgress();
      setResetOpen(false);
      await load();
      showToast(zh.me.resetDone);
    } catch (error: unknown) {
      console.warn('重置进度失败', error);
      showToast(zh.me.loadError);
    }
  }

  async function shiftDue() {
    try {
      await advanceAllDueByOneDay();
      showToast(zh.me.shiftDone);
    } catch (error: unknown) {
      console.warn('开发时间拨动失败', error);
      showToast(zh.me.loadError);
    }
  }

  async function toggleReminder(value: boolean) {
    if (!value) {
      try {
        await disableDailyReminder();
        await setSetting('reminder_enabled', 'false');
        setReminderEnabled(false);
      } catch (error: unknown) {
        console.warn('关闭提醒失败', error);
        showToast(zh.me.loadError);
      }
      return;
    }
    try {
      const allowed = await enableDailyReminder();
      if (!allowed) {
        setPermissionOpen(true);
        setReminderEnabled(false);
        return;
      }
      await setSetting('reminder_enabled', 'true');
      setReminderEnabled(true);
      const tipShown = await getSetting('reminder_tip_shown');
      if (tipShown !== 'true') {
        await setSetting('reminder_tip_shown', 'true');
        setReminderGuideOpen(true);
      }
    } catch (error: unknown) {
      console.warn('开启提醒失败', error);
      setReminderEnabled(false);
      showToast(zh.me.loadError);
    }
  }

  function clearCache(): void {
    void clearAICache()
      .then(() => showToast(zh.me.cacheCleared))
      .catch((error: unknown) => {
        console.warn('AI 缓存清理失败', error); showToast(zh.me.loadError);
      });
  }

  function openLimit(key: LimitSelector['key']): void { setSelector(buildLimitSelector(key, { newLimit, reviewLimit, reviewCycleDays })); }

  return (
    <>
      {settingsOpen ? (
        <MePreferences
          decks={decks}
          enabled={enabled}
          learned={learned}
          newLimit={newLimit}
          reviewLimit={reviewLimit}
          reviewCycleDays={reviewCycleDays}
          reminderEnabled={reminderEnabled}
          reminderTime={reminderTime}
          summary={summary}
          aiGeneration={aiGeneration}
          failed={failed}
          onBack={() => setSettingsOpen(false)}
          onLimit={openLimit}
          onDeck={(id, value) => void toggleDeck(id, value)}
          onToggleLearned={(id, value) => void toggleLearned(id, value)}
          onReminder={(value) => void toggleReminder(value)}
          onClearAI={clearCache}
          onReset={() => setResetOpen(true)}
          onShiftDue={() => void shiftDue()}
        />
      ) : (
        <MyLearningHome
          decks={decks}
          newLimit={newLimit}
          onAdjust={() => openLimit('daily_new_limit')}
          onSettings={() => setSettingsOpen(true)}
        />
      )}
      <MeScreenSheets
        onPermissionClose={() => setPermissionOpen(false)}
        onReminderGuideClose={() => setReminderGuideOpen(false)}
        onResetClose={() => setResetOpen(false)}
        onResetConfirm={() => void doReset()}
        onSelectLimit={(value) => {
          if (selector) void saveLimit(selector.key, value);
        }}
        onSelectorClose={() => setSelector(null)}
        permissionOpen={permissionOpen}
        reminderGuideOpen={reminderGuideOpen}
        resetOpen={resetOpen}
        selector={selector}
      />
    </>
  );
}

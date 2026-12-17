import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { meStyles } from './MeSettingsStyles';
import { SettingsRow } from './SettingsRow';
import { DeckTree } from './DeckTree';
import { zh } from '@/i18n/zh';
import { colors, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';

export type LimitKey =
  | 'daily_new_limit'
  | 'daily_review_limit'
  | 'review_cycle_days';
export type LimitSelector = {
  key: LimitKey;
  title: string;
  options: number[];
  value: number;
};

export function buildLimitSelector(
  key: LimitKey,
  values: { newLimit: number; reviewLimit: number; reviewCycleDays: number },
): LimitSelector {
  if (key === 'review_cycle_days') {
    return {
      key,
      title: zh.me.reviewCycle,
      options: [3, 4],
      value: values.reviewCycleDays,
    };
  }
  return {
    key,
    title: key === 'daily_new_limit' ? zh.me.dailyNew : zh.me.dailyReview,
    options:
      key === 'daily_new_limit' ? [10, 15, 20, 30, 50] : [40, 80, 120, 200],
    value: key === 'daily_new_limit' ? values.newLimit : values.reviewLimit,
  };
}

type Props = {
  decks: Deck[];
  enabled: Set<string>;
  learned: Set<string>;
  newLimit: number;
  reviewLimit: number;
  reviewCycleDays: number;
  reminderEnabled: boolean;
  reminderTime: string;
  onLimit: (key: LimitKey) => void;
  onDeck: (id: string, value: boolean) => void;
  onToggleLearned: (id: string, value: boolean) => void;
  onReminder: (value: boolean) => void;
  onTagOrder: () => void;
};

export function MeLearningSettings({
  decks,
  enabled,
  learned,
  newLimit,
  reviewLimit,
  reviewCycleDays,
  reminderEnabled,
  reminderTime,
  onLimit,
  onDeck,
  onToggleLearned,
  onReminder,
  onTagOrder,
}: Props) {
  const { styles, colors } = useThemedStyles(meStyles);
  const [guideOpen, setGuideOpen] = useState(false);
  return (
    <>
      <Text style={styles.group}>{zh.me.learning}</Text>
      <View style={styles.panel}>
        <SettingsRow
          label={zh.me.dailyNew}
          value={String(newLimit)}
          onPress={() => onLimit('daily_new_limit')}
        />
        <SettingsRow
          label={zh.me.dailyReview}
          value={String(reviewLimit)}
          onPress={() => onLimit('daily_review_limit')}
        />
        <SettingsRow
          label={zh.me.reviewCycle}
          value={zh.me.reviewCycleDays(reviewCycleDays)}
          onPress={() => onLimit('review_cycle_days')}
        />
        <SettingsRow label={zh.me.tagOrder} onPress={onTagOrder} />
        <DeckTree
          decks={decks}
          enabled={enabled}
          learned={learned}
          onToggle={onDeck}
          onToggleLearned={onToggleLearned}
        />
        <SettingsRow
          accessory={
            <Switch
              onValueChange={onReminder}
              thumbColor={reminderEnabled ? colors.primary : colors.textMute}
              trackColor={{ false: colors.border, true: colors.primaryDim }}
              value={reminderEnabled}
            />
          }
          label={zh.me.reminder}
          last
          value={
            reminderEnabled ? zh.reminder.enabledMaybeLate : `${reminderTime} · ${zh.reminder.disabled}`
          }
        />
        <View style={styles.guide}>
          <Pressable accessibilityRole="button" onPress={() => setGuideOpen((value) => !value)}>
            <Text style={styles.guideToggle}>
              {guideOpen ? zh.reminder.collapse : zh.reminder.expand}
            </Text>
          </Pressable>
          {guideOpen ? <Text style={styles.guideBody}>{zh.reminder.guideBody}</Text> : null}
        </View>
      </View>
    </>
  );
}

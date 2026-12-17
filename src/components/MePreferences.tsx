import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AppearanceSettings } from './AppearanceSettings';
import { MeDataSettings } from './MeDataSettings';
import { MeLearningSettings, type LimitSelector } from './MeLearningSettings';
import { meStyles } from './MeSettingsStyles';
import { Screen } from './Screen';
import { zh } from '@/i18n/zh';
import { colors, space, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';

type MePreferencesProps = {
  decks: Deck[];
  enabled: Set<string>;
  learned: Set<string>;
  newLimit: number;
  reviewLimit: number;
  reviewCycleDays: number;
  reminderEnabled: boolean;
  reminderTime: string;
  summary: { cards: number; decks: number };
  aiGeneration: string;
  failed: boolean;
  onBack: () => void;
  onLimit: (key: LimitSelector['key']) => void;
  onDeck: (id: string, value: boolean) => void;
  onToggleLearned: (id: string, value: boolean) => void;
  onReminder: (value: boolean) => void;
  onClearAI: () => void;
  onReset: () => void;
  onShiftDue: () => void;
};

export function MePreferences(props: MePreferencesProps) {
  const { styles, colors } = useThemedStyles(meStyles);
  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={localStyles.header}>
          <Pressable
            accessibilityLabel={zh.common.back}
            accessibilityRole="button"
            hitSlop={8}
            onPress={props.onBack}
            style={localStyles.back}
          >
            <Ionicons color={colors.textDim} name="chevron-back" size={22} />
          </Pressable>
          <Text style={styles.title}>{zh.me.preferences}</Text>
          <View style={localStyles.back} />
        </View>
        <Text style={styles.description}>{zh.me.description}</Text>
        <AppearanceSettings />
        {props.failed ? <Text style={styles.error}>{zh.me.loadError}</Text> : null}
        <MeLearningSettings
          decks={props.decks}
          enabled={props.enabled}
          learned={props.learned}
          newLimit={props.newLimit}
          onDeck={props.onDeck}
          onToggleLearned={props.onToggleLearned}
          onLimit={props.onLimit}
          onReminder={props.onReminder}
          onTagOrder={() => router.push('/tag-order')}
          reminderEnabled={props.reminderEnabled}
          reminderTime={props.reminderTime}
          reviewCycleDays={props.reviewCycleDays}
          reviewLimit={props.reviewLimit}
        />
        <MeDataSettings
          cards={props.summary.cards}
          decks={props.summary.decks}
          onAISettings={() => router.push('/ai-settings')}
          aiGeneration={props.aiGeneration}
          onAICards={() => router.push('/ai-cards')}
          onDeckUpdate={() => router.push('/deck-update')}
          onClearAI={props.onClearAI}
          onRegenerate={() => router.push('/study')}
          onReset={props.onReset}
          onShiftDue={props.onShiftDue}
        />
      </ScrollView>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  back: { width: 44, minHeight: 44, justifyContent: 'center' },
});

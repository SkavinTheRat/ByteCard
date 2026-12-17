import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { zh } from '@/i18n/zh';
import { colors, fonts, radius, space, stroke, type, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';

export type DeckTreeProps = {
  decks: Deck[];
  enabled: Set<string>;
  learned: Set<string>;
  onToggle: (id: string, value: boolean) => void;
  onToggleLearned: (id: string, value: boolean) => void;
};

export function DeckTree({
  decks,
  enabled,
  learned,
  onToggle,
  onToggleLearned,
}: DeckTreeProps) {
  const { styles } = useThemedStyles(staticStyles);
  return (
    <View>
      <View style={styles.rootRow}>
        <Text style={styles.rootText}>{zh.me.decks}</Text>
      </View>
      {decks.length === 0 ? (
        <Text style={styles.empty}>{zh.me.decksEmpty}</Text>
      ) : (
        decks.map((deck, index) => (
          <DeckTreeRow
            deck={deck}
            enabled={enabled.has(deck.id)}
            key={deck.id}
            last={index === decks.length - 1}
            learned={learned.has(deck.id)}
            onToggle={onToggle}
            onToggleLearned={onToggleLearned}
          />
        ))
      )}
    </View>
  );
}

type DeckTreeRowProps = {
  deck: Deck;
  last: boolean;
  enabled: boolean;
  learned: boolean;
  onToggle: (id: string, value: boolean) => void;
  onToggleLearned: (id: string, value: boolean) => void;
};

function DeckTreeRow({
  deck,
  last,
  enabled,
  learned,
  onToggle,
  onToggleLearned,
}: DeckTreeRowProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  function handleCheck() {
    if (!learned) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onToggleLearned(deck.id, !learned);
  }
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityLabel={zh.me.learnedToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: learned }}
        hitSlop={14}
        onPress={handleCheck}
        style={[styles.checkbox, learned && styles.checkboxOn]}
      >
        {learned ? (
          <Ionicons color={colors.primary} name="checkmark" size={13} />
        ) : null}
      </Pressable>
      <Text style={styles.connector}>{last ? '└──' : '├──'}</Text>
      <View style={styles.nameColumn}>
        <Text style={[styles.name, learned && styles.nameLearned]}>
          {deck.name}
        </Text>
        <Text style={styles.code}>{deck.code}</Text>
      </View>
      {deck.description ? (
        <Text style={styles.description}>{deck.description}</Text>
      ) : (
        <View style={styles.description} />
      )}
      <Switch
        onValueChange={(value) => onToggle(deck.id, value)}
        thumbColor={enabled ? colors.primary : colors.textMute}
        trackColor={{ false: colors.border, true: colors.primaryDim }}
        value={enabled}
      />
    </View>
  );
}

const staticStyles = StyleSheet.create({
  rootRow: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
    borderBottomWidth: stroke.hair,
    borderBottomColor: colors.border,
  },
  rootText: { ...type.small, color: colors.text, fontFamily: fonts.semibold },
  empty: {
    ...type.caption,
    color: colors.textMute,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  row: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: stroke.thin,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { borderColor: colors.primary },
  // 固定宽度 + 不换行：1.3x 字体缩放下连接符列保持对齐的关键。
  connector: {
    ...type.small,
    fontFamily: fonts.mono,
    color: colors.textMute,
    width: 30,
  },
  nameColumn: { flexShrink: 1, gap: 2 },
  name: { ...type.small, color: colors.text },
  nameLearned: { color: colors.textMute },
  code: { ...type.micro, color: colors.textMute },
  description: { ...type.caption, color: colors.textMute, flex: 1 },
});

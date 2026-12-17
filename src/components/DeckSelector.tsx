import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { zh } from '@/i18n/zh';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';

type DeckSelectorProps = {
  decks: Deck[];
  activeDeckId: string;
  onSelect: (deckId: string) => void;
};

export function DeckSelector({
  decks,
  activeDeckId,
  onSelect,
}: DeckSelectorProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const active = decks.find((deck) => deck.id === activeDeckId);

  return (
    <>
      <Pressable
        accessibilityLabel={zh.today.selectDeck}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
      >
        {active ? (
          <View style={[styles.dot, { backgroundColor: active.accent }]} />
        ) : null}
        <Text style={styles.chipText}>{active?.code ?? '--'}</Text>
        <Ionicons color={colors.textDim} name="chevron-down" size={14} />
      </Pressable>
      <Modal
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
        transparent
        visible={open}
      >
        <View style={styles.backdrop}>
          <Pressable
            accessibilityLabel={zh.common.close}
            accessibilityRole="button"
            onPress={() => setOpen(false)}
            style={styles.backdropDismiss}
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, space.lg) },
            ]}
          >
            <Text style={styles.sheetTitle}>{zh.today.selectDeck}</Text>
            <ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.deckList}
              style={styles.deckScroll}
            >
              {decks
                .filter((deck) => deck.enabled)
                .map((deck) => (
                  <Pressable
                    accessibilityRole="button"
                    key={deck.id}
                    onPress={() => {
                      setOpen(false);
                      onSelect(deck.id);
                    }}
                    style={({ pressed }) => [
                      styles.deckRow,
                      deck.id === activeDeckId && styles.deckRowActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.dot, { backgroundColor: deck.accent }]} />
                    <Text style={styles.deckName}>{deck.name}</Text>
                    <Text style={styles.deckCode}>{deck.code}</Text>
                  </Pressable>
                ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const staticStyles = StyleSheet.create({
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: stroke.hair,
    borderRadius: radius.pill,
  },
  chipText: { ...type.micro, color: colors.text },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pressed: { backgroundColor: colors.surfaceHigh },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.backdrop,
  },
  backdropDismiss: { ...StyleSheet.absoluteFill },
  deckScroll: { flexGrow: 0, flexShrink: 1 },
  deckList: { gap: space.sm },
  sheet: {
    maxHeight: '82%',
    backgroundColor: colors.surfaceAlt,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderColor: colors.borderStrong,
    borderWidth: stroke.hair,
    padding: space.xl,
    gap: space.sm,
  },
  sheetTitle: { ...type.title, color: colors.text, marginBottom: space.sm },
  deckRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  deckRowActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: stroke.hair,
  },
  deckName: { ...type.body, color: colors.text, flex: 1 },
  deckCode: { ...type.micro, color: colors.textDim },
});

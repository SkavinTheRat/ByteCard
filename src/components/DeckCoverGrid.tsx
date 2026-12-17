import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { zh } from '@/i18n/zh';
import { colors, radius, space, type, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';
import { DeckCover } from './DeckCover';

type DeckCoverGridProps = {
  decks: Deck[];
  visible: boolean;
  activeDeckId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
};

export function DeckCoverGrid({
  decks,
  visible,
  activeDeckId,
  onClose,
  onSelect,
}: DeckCoverGridProps) {
  const { styles, colors } = useThemedStyles(staticStyles);
  const insets = useSafeAreaInsets();
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityLabel={zh.common.close}
          accessibilityRole="button"
          onPress={onClose}
          style={styles.backdropDismiss}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
          <View style={styles.header}>
            <Text style={styles.title}>{zh.today.selectDeck}</Text>
            <Pressable
              accessibilityLabel={zh.common.close}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
              style={styles.close}
            >
              <Ionicons color={colors.textDim} name="close" size={21} />
            </Pressable>
          </View>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.grid}
            style={styles.gridScroll}
          >
            {decks.filter((deck) => deck.enabled).map((deck) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: deck.id === activeDeckId }}
                key={deck.id}
                onPress={() => onSelect(deck.id)}
                style={({ pressed }) => [
                  styles.item,
                  deck.id === activeDeckId && styles.selected,
                  pressed && styles.pressed,
                ]}
              >
                <DeckCover deck={deck} />
                <Text numberOfLines={2} style={styles.name}>{deck.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const staticStyles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.backdrop },
  backdropDismiss: { ...StyleSheet.absoluteFill },
  gridScroll: { flexGrow: 0, flexShrink: 1 },
  sheet: {
    maxHeight: '82%',
    backgroundColor: colors.surfaceAlt,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
  },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
  title: { ...type.title, color: colors.text, flex: 1 },
  close: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  item: { width: 102, alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.lg },
  selected: { backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.75 },
  name: { ...type.caption, color: colors.text, textAlign: 'center', minHeight: 34 },
});

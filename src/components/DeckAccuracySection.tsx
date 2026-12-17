import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { DeckAccuracyRow } from '@/components/DeckAccuracyRow';
import type { DeckAccuracy } from '@/db/repository';
import { zh } from '@/i18n/zh';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';
import { findWeakestTopic } from '@/ai/topics';

type DeckAccuracySectionProps = {
  decks: DeckAccuracy[];
};

export function DeckAccuracySection({ decks }: DeckAccuracySectionProps) {
  const { styles } = useThemedStyles(staticStyles);
  async function generateForDeck(deckId: string) {
    const topic = await findWeakestTopic(deckId);
    router.push({
      pathname: '/ai-card',
      params: {
        deckId,
        topicId: topic?.id ?? '',
        point: topic?.points[0] ?? '',
      },
    });
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{zh.stats.deckTitle}</Text>
      {decks.length ? (
        <View style={styles.deckList}>
          {decks.map((deck) => (
            <DeckAccuracyRow
              item={deck}
              key={deck.deckId}
              onGenerate={() => void generateForDeck(deck.deckId)}
            />
          ))}
        </View>
      ) : (
        <Text style={styles.muted}>{zh.stats.deckEmpty}</Text>
      )}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  section: {
    padding: space.lg,
    backgroundColor: colors.surface,
    borderWidth: stroke.hair,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  sectionTitle: { ...type.small, color: colors.text, marginBottom: space.md },
  deckList: { gap: space.lg },
  muted: { ...type.caption, color: colors.textMute },
});

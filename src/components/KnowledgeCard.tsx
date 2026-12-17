import { StyleSheet, Text, View } from 'react-native';
import { memo } from 'react';
import type { Card } from '@/types';
import { radius, space, stroke, type, useTheme } from '@/theme';
import { CodeView } from './CodeView';

type KnowledgeCardProps = {
  card: Card;
  badge?: string;
};

export const KnowledgeCard = memo(function KnowledgeCard({
  card,
  badge,
}: KnowledgeCardProps) {
  const { colors, fonts } = useTheme();
  return (
    <View style={styles.card}>
      <View style={styles.body}>
        {badge ? (
          <View style={[styles.badge, { borderColor: colors.warning }]}>
            <Text style={[styles.badgeText, { color: colors.warning }]}>{badge}</Text>
          </View>
        ) : null}
        <Text
          style={[
            styles.question,
            { color: colors.text, fontFamily: fonts.displayChinese },
          ]}
        >
          {card.question}
        </Text>
        {card.code ? <CodeView code={card.code} /> : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: 'transparent' },
  badge: {
    borderWidth: stroke.hair,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  badgeText: { ...type.micro },
  body: { paddingVertical: space.xl, gap: space.md },
  question: { ...type.card },
});

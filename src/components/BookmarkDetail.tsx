import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BookmarkedCardItem } from '@/db/repository';
import { zh } from '@/i18n/zh';
import { colors, radius, space, type, useThemedStyles } from '@/theme';
import { formatCorrectAnswer, formatStoredAnswer } from '@/utils/cardAnswers';
import { CodeView } from './CodeView';

type BookmarkDetailProps = {
  item: BookmarkedCardItem;
  onRemove: () => void;
};

export function BookmarkDetail({ item, onRemove }: BookmarkDetailProps) {
  const { styles } = useThemedStyles(staticStyles);
  const card = item.card;
  const userAnswer = card ? formatStoredAnswer(card, item.answerRaw) : null;
  return (
    <View style={styles.detail}>
      <Text style={styles.question}>{item.question}</Text>
      {card?.code ? <CodeView code={card.code} /> : null}
      {card ? (
        <>
          <Text style={styles.label}>{zh.bookmarks.answer}</Text>
          <Text style={styles.answer}>{formatCorrectAnswer(card)}</Text>
          {userAnswer ? (
            <>
              <Text style={styles.label}>{zh.bookmarks.userAnswer}</Text>
              <Text style={styles.body}>{userAnswer}</Text>
            </>
          ) : null}
          <Text style={styles.label}>{zh.bookmarks.explanation}</Text>
          <Text style={styles.body}>{card.explain}</Text>
          <View style={styles.tags}>
            {card.tags.map((tag) => (
              <Text key={tag} style={styles.tag}>{tag}</Text>
            ))}
          </View>
        </>
      ) : (
        <Text style={styles.unsupported}>{zh.bookmarks.unsupported}</Text>
      )}
      <Pressable
        accessibilityLabel={zh.bookmarks.remove}
        accessibilityRole="button"
        hitSlop={8}
        onPress={onRemove}
        style={styles.remove}
      >
        <Text style={styles.removeText}>{zh.bookmarks.remove}</Text>
      </Pressable>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  detail: { gap: space.sm, paddingTop: space.md },
  question: { ...type.card, color: colors.text },
  label: { ...type.micro, color: colors.textDim, marginTop: space.sm },
  answer: { ...type.body, color: colors.primary },
  body: { ...type.small, color: colors.text },
  unsupported: { ...type.small, color: colors.warning },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  tag: {
    ...type.micro,
    color: colors.textDim,
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  remove: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  removeText: { ...type.small, color: colors.danger },
});

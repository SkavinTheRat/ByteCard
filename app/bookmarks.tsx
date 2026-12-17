import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookmarkDetail } from '@/components/BookmarkDetail';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import {
  listBookmarkedCards,
  setCardBookmarked,
  type BookmarkedCardItem,
} from '@/db/repository';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import { colors, radius, space, type, useThemedStyles } from '@/theme';

function markedDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '--' : date.toLocaleDateString('zh-CN');
}

export default function BookmarksScreen() {
  const { styles, colors } = useThemedStyles(staticStyles);
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<BookmarkedCardItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listBookmarkedCards();
      setItems(rows);
      setFailed(false);
    } catch (error: unknown) {
      console.warn('标记列表读取失败', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function remove(cardId: string): Promise<void> {
    try {
      await setCardBookmarked(cardId, false);
      setItems((current) => current.filter((item) => item.cardId !== cardId));
      setExpandedId((current) => (current === cardId ? null : current));
      showToast(zh.bookmarks.removed);
    } catch (error: unknown) {
      console.warn('取消标记失败', error);
      showToast(zh.bookmarks.saveError);
    }
  }

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={zh.common.back}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.back()}
          style={styles.back}
        >
          <Ionicons color={colors.textDim} name="chevron-back" size={22} />
        </Pressable>
        <Text style={styles.title}>{zh.bookmarks.title}</Text>
        <View style={styles.back} />
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + space.xxxl },
        ]}
      >
        <Text style={styles.count}>{zh.bookmarks.count(items.length)}</Text>
        {loading ? <Text style={styles.message}>{zh.bookmarks.loading}</Text> : null}
        {failed ? (
          <View style={styles.center}>
            <Text style={styles.error}>{zh.bookmarks.loadError}</Text>
            <PrimaryButton label={zh.common.retry} onPress={() => void load()} />
          </View>
        ) : null}
        {!loading && !failed && items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.message}>{zh.bookmarks.empty}</Text>
            <PrimaryButton
              label={zh.bookmarks.study}
              onPress={() => router.push('/study')}
            />
          </View>
        ) : null}
        {!failed
          ? items.map((item) => {
              const expanded = expandedId === item.cardId;
              return (
                <View key={item.cardId} style={styles.card}>
                  <Pressable
                    accessibilityLabel={item.question}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() => setExpandedId(expanded ? null : item.cardId)}
                    style={styles.summary}
                  >
                    <View style={styles.deckLine}>
                      <View
                        style={[styles.deckDot, { backgroundColor: item.deck.accent }]}
                      />
                      <Text style={styles.deck}>{item.deck.name}</Text>
                      <Ionicons
                        color={colors.textMute}
                        name={expanded ? 'chevron-up' : 'chevron-forward'}
                        size={17}
                      />
                    </View>
                    <Text numberOfLines={expanded ? undefined : 2} style={styles.question}>
                      {item.question}
                    </Text>
                    <Text style={styles.date}>{markedDate(item.markedAt)}</Text>
                  </Pressable>
                  {expanded ? (
                    <BookmarkDetail item={item} onRemove={() => void remove(item.cardId)} />
                  ) : null}
                </View>
              );
            })
          : null}
      </ScrollView>
    </Screen>
  );
}

const staticStyles = StyleSheet.create({
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
  },
  back: { width: 44, minHeight: 44, justifyContent: 'center' },
  title: { ...type.title, color: colors.text, flex: 1, textAlign: 'center' },
  content: { padding: space.lg, gap: space.md },
  count: { ...type.small, color: colors.textDim },
  center: { alignItems: 'center', gap: space.md },
  empty: { minHeight: 280, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  message: { ...type.body, color: colors.textDim, textAlign: 'center' },
  error: { ...type.small, color: colors.danger, textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  summary: { gap: space.sm },
  deckLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  deckDot: { width: 7, height: 7, borderRadius: radius.pill },
  deck: { ...type.micro, color: colors.textDim, flex: 1 },
  question: { ...type.body, color: colors.text },
  date: { ...type.micro, color: colors.textMute },
});

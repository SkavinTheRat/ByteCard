import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import { radius, space, type, useTheme } from '@/theme';
import {
  normalizeCodeForDisplay,
  splitTokensByLine,
  tokenizeCode,
} from '@/utils/codeHighlight';
import { CodeLine } from './CodeLine';

type CodeViewProps = {
  code: string;
};

export function CodeView({ code }: CodeViewProps) {
  const { name, colors, fonts } = useTheme();
  const lines = useMemo(
    () => splitTokensByLine(tokenizeCode(normalizeCodeForDisplay(code))),
    [code],
  );

  async function copyCode(): Promise<void> {
    try {
      await Clipboard.setStringAsync(code);
      showToast(zh.card.copied);
    } catch (error: unknown) {
      console.warn('代码复制失败', error);
      showToast(zh.card.copyError);
    }
  }

  return (
    <View style={[styles.editor, { backgroundColor: colors.editor.bg }]}>
      <View style={[styles.tab, { backgroundColor: colors.editor.tab }]}>
        <View style={[styles.fileDot, { backgroundColor: colors.primary }]} />
        <Text
          style={[
            styles.file,
            {
              color: colors.editor.comment,
              fontFamily: name === 'medieval' ? fonts.displayLatin : fonts.mono,
            },
          ]}
        >
          {zh.card.codeTitle}
        </Text>
        <Pressable
          accessibilityLabel={zh.card.copy}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => void copyCode()}
          style={styles.copy}
        >
          <Ionicons color={colors.editor.comment} name="copy-outline" size={16} />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.body}>
          {lines.map((tokens, lineIndex) => (
            <CodeLine key={lineIndex} lineNumber={lineIndex + 1} tokens={tokens} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  editor: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  tab: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
  },
  fileDot: { width: 6, height: 6, borderRadius: radius.pill },
  file: {
    ...type.micro,
    flex: 1,
  },
  copy: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -space.md,
  },
  scrollContent: { flexGrow: 1 },
  body: { minWidth: '100%', paddingVertical: space.sm },
});

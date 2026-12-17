import { PixelRatio, StyleSheet, Text, View } from 'react-native';
import { space, stroke, type, useTheme } from '@/theme';
import type { CodeToken, CodeTokenType } from '@/utils/codeHighlight';

type CodeLineProps = {
  lineNumber: number;
  tokens: CodeToken[];
};

export function CodeLine({ lineNumber, tokens }: CodeLineProps) {
  const { colors, fonts } = useTheme();
  const tokenColors: Record<CodeTokenType, string> = {
    keyword: colors.editor.keyword,
    function: colors.editor.function,
    string: colors.editor.string,
    number: colors.editor.number,
    comment: colors.editor.comment,
    plain: colors.editor.text,
  };
  const fontScale = PixelRatio.getFontScale();
  const lineHeight = Math.ceil((type.small.lineHeight + 2) * fontScale);
  const characterWidth = type.small.fontSize * 0.6 * fontScale;
  const text = tokens.map((token) => token.text).join('');
  const leadingSpaces = text.match(/^ */)?.[0].length ?? 0;
  const guideCount = text.trim().length > 0 ? Math.floor(leadingSpaces / 4) : 0;

  return (
    <View style={styles.line}>
      <View style={[styles.gutter, { borderRightColor: colors.editor.guide }]}>
        <Text
          style={[
            styles.lineNumber,
            { lineHeight, minHeight: lineHeight, color: colors.editor.lineNumber },
          ]}
        >
          {lineNumber}
        </Text>
      </View>
      <View style={styles.codeWrap}>
        {Array.from({ length: guideCount }, (_, index) => (
          <View
            key={index}
            pointerEvents="none"
            style={[
              styles.guide,
              {
                left: index * 4 * characterWidth,
                minHeight: lineHeight,
                backgroundColor: colors.editor.guide,
              },
            ]}
          />
        ))}
        <Text
          style={[
            styles.code,
            {
              lineHeight,
              minHeight: lineHeight,
              color: colors.editor.text,
              fontFamily: fonts.mono,
            },
          ]}
        >
          {tokens.length === 0
            ? ' '
            : tokens.map((token, index) => (
                <Text key={index} style={{ color: tokenColors[token.type] }}>
                  {token.text}
                </Text>
              ))}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { minWidth: '100%', flexDirection: 'row', paddingRight: space.lg },
  gutter: {
    width: 38,
    flexShrink: 0,
    alignItems: 'flex-end',
    paddingRight: space.sm,
    marginRight: space.md,
    borderRightWidth: stroke.hair,
  },
  lineNumber: {
    fontSize: type.micro.fontSize,
    textAlign: 'right',
  },
  codeWrap: { flexShrink: 0 },
  code: {
    ...type.small,
    flexShrink: 0,
  },
  guide: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
  },
});

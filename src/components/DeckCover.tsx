import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { deckAccent } from '@/theme';
import { colors, fonts, radius, space, type, useThemedStyles } from '@/theme';
import type { Deck } from '@/types';

function CoverArt({ id, color }: { id: string; color: string }) {
  const common = { stroke: color, strokeWidth: 1.7, fill: 'none' as const };
  if (id.startsWith('py')) {
    return (
      <>
        <Path d="M25 8c-12 0-12 16 0 16s12 16 0 16-12 16 0 16" {...common} />
        <Path d="M35 8c12 0 12 16 0 16s-12 16 0 16 12 16 0 16" {...common} />
        <Circle cx="23" cy="8" r="3" fill={color} />
        <Circle cx="37" cy="56" r="3" fill={color} />
      </>
    );
  }
  if (id === 'ai') {
    return (
      <>
        <Path d="M30 8C12 8 10 24 17 30 6 42 18 56 30 52V8Zm0 0c18 0 20 16 13 22 11 12-1 26-13 22" {...common} />
        <Path d="M18 22h12m0 18h12M22 44l8-8 12 6" {...common} />
        <Circle cx="18" cy="22" r="2.5" fill={color} />
        <Circle cx="42" cy="40" r="2.5" fill={color} />
      </>
    );
  }
  if (id === 'co') {
    return (
      <>
        <Rect x="15" y="14" width="30" height="30" rx="3" {...common} />
        <Rect x="23" y="22" width="14" height="14" {...common} />
        <Path d="M20 4v10m10-10v10m10-10v10M20 44v10m10-10v10m10-10v10M5 20h10M5 30h10M5 40h10m30-20h10M45 30h10M45 40h10" {...common} />
      </>
    );
  }
  if (id === 'os') {
    return (
      <>
        <Rect x="8" y="10" width="34" height="28" rx="2" {...common} />
        <Rect x="15" y="18" width="34" height="28" rx="2" {...common} />
        <Rect x="22" y="26" width="30" height="28" rx="2" {...common} />
      </>
    );
  }
  if (id === 'cn' || id.startsWith('agent')) {
    return (
      <>
        <Path d="M30 30 12 12m18 18 18-18M30 30 10 50m20-20 20 20M12 12h36M10 50h40" {...common} />
        {[[30,30],[12,12],[48,12],[10,50],[50,50]].map(([x,y]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r="5" {...common} />
        ))}
      </>
    );
  }
  if (id.startsWith('llm')) {
    return (
      <>
        {[10,25,40].flatMap((x) => [10,25,40].map((y) => (
          <Rect key={`${x}-${y}`} x={x} y={y} width="9" height="9" rx="1" {...common} />
        )))}
      </>
    );
  }
  return (
    <>
      <Path d="M30 30v26M30 30 14 14m16 16 16-16M30 42 16 50m14-8 14 8M14 14v36m32-36v36" {...common} />
      {[[30,26],[14,10],[46,10],[14,52],[46,52],[30,56]].map(([x,y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r="4" {...common} />
      ))}
    </>
  );
}

export function DeckCover({ deck }: { deck: Deck }) {
  const { styles } = useThemedStyles(staticStyles);
  const accent = deckAccent(deck);
  return (
    <View
      accessibilityLabel={deck.name}
      style={[styles.cover, { backgroundColor: `${accent}14` }]}
    >
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <Svg width={60} height={64} viewBox="0 0 60 64">
        <CoverArt id={deck.id} color={accent} />
      </Svg>
      <Text numberOfLines={1} style={styles.name}>{deck.name}</Text>
      <Text numberOfLines={1} style={styles.code}>{deck.code}</Text>
    </View>
  );
}

const staticStyles = StyleSheet.create({
  cover: {
    width: 82,
    minHeight: 110,
    borderRadius: radius.lg,
    padding: space.sm,
    overflow: 'hidden',
    alignItems: 'flex-start',
  },
  accent: { width: 66, height: 4, borderRadius: radius.pill, marginBottom: space.xs },
  name: { ...type.micro, color: colors.text, fontFamily: fonts.semibold },
  code: { ...type.micro, color: colors.textDim },
});

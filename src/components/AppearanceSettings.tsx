import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { zh } from '@/i18n/zh';
import { colors, radius, space, type, useThemedStyles } from '@/theme';
import { themes, type ThemeName } from '@/theme/themes';

const names: ThemeName[] = ['dark', 'light', 'medieval'];

export function AppearanceSettings() {
  const { name: current, setTheme, styles, colors: active } = useThemedStyles(staticStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{zh.theme.title}</Text>
      {names.map((name) => {
        const palette = themes[name];
        const selected = current === name;
        const label = zh.theme[name];
        const description = name === 'dark'
          ? zh.theme.darkDescription
          : name === 'light'
            ? zh.theme.lightDescription
            : zh.theme.medievalDescription;
        return (
          <Pressable
            accessibilityLabel={`${label}，${description}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={name}
            onPress={() => void setTheme(name).catch(() => undefined)}
            style={({ pressed }) => [
              styles.card,
              { borderColor: selected ? active.primary : active.border },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.swatches}>
              {[palette.bg, palette.surfaceHigh, palette.primary, palette.text].map((color) => (
                <View key={color} style={[styles.swatch, { backgroundColor: color }]} />
              ))}
            </View>
            <View style={styles.body}>
              <Text style={styles.name}>{label}</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
            {selected ? (
              <Ionicons color={active.primary} name="checkmark-circle" size={20} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  section: { gap: space.sm },
  title: { ...type.title, color: colors.text },
  card: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
  },
  swatches: { flexDirection: 'row', gap: space.xs },
  swatch: { width: 18, height: 18, borderRadius: radius.pill },
  body: { flex: 1, gap: space.xs },
  name: { ...type.body, color: colors.text },
  description: { ...type.caption, color: colors.textDim },
  pressed: { opacity: 0.75 },
});

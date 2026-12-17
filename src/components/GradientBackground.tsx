import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { radius, useTheme } from '@/theme';

export function GradientBackground() {
  const reduceMotion = useReducedMotion();
  const { name, background, colors } = useTheme();
  return (
    <Animated.View
      key={name}
      entering={FadeIn.duration(reduceMotion ? 0 : 180)}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="base" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={background.stops[0]} />
            <Stop offset="0.52" stopColor={background.stops[1]} />
            <Stop offset="1" stopColor={background.stops[2]} />
          </LinearGradient>
          <RadialGradient id="main" cx="18%" cy="8%" rx="85%" ry="58%">
            <Stop offset="0" stopColor={background.glow[0]} stopOpacity={0.58} />
            <Stop offset="1" stopColor={background.glow[0]} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="side" cx="100%" cy="48%" rx="68%" ry="58%">
            <Stop offset="0" stopColor={background.glow[1]} stopOpacity={0.38} />
            <Stop offset="1" stopColor={background.glow[1]} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="bottom" cx="42%" cy="100%" rx="82%" ry="48%">
            <Stop offset="0" stopColor={background.glow[2]} stopOpacity={0.28} />
            <Stop offset="1" stopColor={background.glow[2]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#base)" />
        <Rect width="100%" height="100%" fill="url(#main)" />
        <Rect width="100%" height="100%" fill="url(#side)" />
        <Rect width="100%" height="100%" fill="url(#bottom)" />
      </Svg>
      {name === 'medieval' ? (
        <>
          <Image
            source={require('../../assets/medieval/metz-border.jpg')}
            style={styles.manuscript}
            resizeMode="cover"
          />
          <View style={[styles.paperOuter, { borderColor: colors.primaryDim }]}>
            <View style={[styles.paperInner, { borderColor: colors.primaryDim, backgroundColor: colors.surface }]} />
          </View>
        </>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  manuscript: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%', height: '100%', opacity: 0.22,
  },
  paperOuter: {
    position: 'absolute', left: 29, right: 29, top: 43, bottom: 11,
    borderWidth: 1, borderRadius: radius.sm, padding: 2,
  },
  paperInner: { flex: 1, borderWidth: 1, borderRadius: radius.sm, opacity: 0.97 },
});

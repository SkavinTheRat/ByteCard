import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { zh } from '@/i18n/zh';
import type { RetentionPoint } from '@/srs/retention';
import { colors, fonts, space, type, useThemedStyles } from '@/theme';

type RetentionCurveProps = {
  points: RetentionPoint[];
  height?: number;
};

const MAX_OFFSET = 14;
const Y_MIN = 0.5;
const TARGET = 0.9;
const PAD_TOP = 8;
const PAD_BOTTOM = 20;
const PAD_X = 20;

export function RetentionCurve({ points, height = 140 }: RetentionCurveProps) {
  const { styles, colors, fonts } = useThemedStyles(staticStyles);
  const [width, setWidth] = useState(0);

  function onLayout(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width);
  }

  if (points.length === 0) {
    return (
      <View onLayout={onLayout} style={styles.emptyWrap}>
        <Text style={styles.empty}>{zh.stats.retentionEmpty}</Text>
      </View>
    );
  }

  const innerWidth = Math.max(0, width - PAD_X * 2);
  const innerHeight = Math.max(0, height - PAD_TOP - PAD_BOTTOM);
  const x = (offset: number) =>
    PAD_X + (Math.min(MAX_OFFSET, Math.max(0, offset)) / MAX_OFFSET) * innerWidth;
  const y = (predicted: number) => {
    const clamped = Math.min(1, Math.max(Y_MIN, predicted));
    return PAD_TOP + (1 - (clamped - Y_MIN) / (1 - Y_MIN)) * innerHeight;
  };

  const polyline = points
    .map((point) => `${x(point.dayOffset)},${y(point.predicted)}`)
    .join(' ');
  const today = points[0];

  return (
    <View onLayout={onLayout} style={{ height }}>
      {width > 0 ? (
        <Svg height={height} width={width}>
          <Line
            stroke={colors.warning}
            strokeDasharray="4 4"
            strokeOpacity={0.6}
            strokeWidth={1}
            x1={PAD_X}
            x2={width - PAD_X}
            y1={y(TARGET)}
            y2={y(TARGET)}
          />
          <Polyline
            fill="none"
            points={polyline}
            stroke={colors.primary}
            strokeOpacity={0.55}
            strokeWidth={2}
          />
          {today ? (
            <Circle
              cx={x(today.dayOffset)}
              cy={y(today.predicted)}
              fill={colors.primary}
              r={3.5}
            />
          ) : null}
          <SvgText
            fill={colors.textMute}
            fontFamily={fonts.mono}
            fontSize={10}
            textAnchor="start"
            x={PAD_X}
            y={height - 4}
          >
            {zh.stats.retentionToday}
          </SvgText>
          <SvgText
            fill={colors.textMute}
            fontFamily={fonts.mono}
            fontSize={10}
            textAnchor="middle"
            x={x(7)}
            y={height - 4}
          >
            {zh.stats.retentionDay7}
          </SvgText>
          <SvgText
            fill={colors.textMute}
            fontFamily={fonts.mono}
            fontSize={10}
            textAnchor="end"
            x={width - PAD_X}
            y={height - 4}
          >
            {zh.stats.retentionDay14}
          </SvgText>
        </Svg>
      ) : null}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  emptyWrap: {
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.lg,
  },
  empty: { ...type.caption, color: colors.textMute, textAlign: 'center' },
});

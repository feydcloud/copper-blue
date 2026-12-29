import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { Txt } from '@/components/text';
import { duration, easeOut } from '@/motion';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SIZE = 220;
const CENTER = SIZE / 2;
const ARC_RADIUS = 100;
const HUB = 76;
const TICKS = 36;
/** The dial starts at the lower left and runs clockwise. Degrees, with 0 pointing right. */
const START = 140;
const SWEEP = 260;

function pointAt(angle: number, distance: number) {
  const radians = (angle * Math.PI) / 180;
  return { x: CENTER + Math.cos(radians) * distance, y: CENTER + Math.sin(radians) * distance };
}

const FROM = pointAt(START, ARC_RADIUS);
const TO = pointAt(START + SWEEP, ARC_RADIUS);
const ARC = `M${FROM.x} ${FROM.y}A${ARC_RADIUS} ${ARC_RADIUS} 0 1 1 ${TO.x} ${TO.y}`;
const ARC_LENGTH = (SWEEP / 360) * 2 * Math.PI * ARC_RADIUS;

interface Props {
  value: number;
  max: number;
  /** Numbers printed around the dial. */
  marks: number[];
  caption: string;
  accessibilityLabel: string;
}

/** A speedometer dial with the value in the middle. */
export function Gauge({ value, max, marks, caption, accessibilityLabel }: Props) {
  const { primary, art } = useTheme();
  const gradientId = `gauge${useId().replace(/\W/g, '')}`;
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  // One value moves the arc and the needle, so they can't drift apart.
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(share, { duration: duration.gauge, easing: easeOut }));
  }, [progress, share]);
  const needle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${START + SWEEP * progress.get()}deg` }],
  }));
  const arc = useAnimatedProps(() => ({
    strokeDashoffset: ARC_LENGTH * (1 - progress.get()),
    // The round end would leave a dot at zero.
    strokeOpacity: progress.get() > 0.002 ? 1 : 0,
  }));

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.gauge}>
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={primary.bright} />
            <Stop offset="1" stopColor={art[1]} />
          </LinearGradient>
        </Defs>
        <Path
          d={ARC}
          stroke={colors.outlineStrong}
          strokeWidth={9}
          strokeLinecap="round"
          fill="none"
        />
        <AnimatedPath
          animatedProps={arc}
          d={ARC}
          stroke={`url(#${gradientId})`}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={[ARC_LENGTH, ARC_LENGTH * 2]}
          fill="none"
        />
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const at = START + (SWEEP * i) / TICKS;
          const inner = pointAt(at, 53);
          const outer = pointAt(at, i % 6 === 0 ? 61 : 58);
          return (
            <Line
              key={i}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={i / TICKS <= share ? primary.base : colors.outlineStrong}
              strokeWidth={1.5}
            />
          );
        })}
      </Svg>
      {marks.map((mark) => {
        const { x, y } = pointAt(START + (SWEEP * mark) / Math.max(max, 1), 78);
        return (
          <View key={mark} style={[styles.mark, { left: x - 18, top: y - 9 }]}>
            <Txt variant="labelSm" color={colors.textMuted} maxFontSizeMultiplier={1}>
              {mark}
            </Txt>
          </View>
        );
      })}
      <Animated.View style={[styles.needle, needle]}>
        <View style={[styles.point, { borderLeftColor: primary.bright }]} />
      </Animated.View>
      <View
        style={[
          styles.hub,
          {
            backgroundColor: primary.base,
            backgroundImage: `linear-gradient(140deg, ${primary.bright}, ${art[1]})`,
          },
        ]}
      >
        <Txt variant="headlineLg" color={primary.on} maxFontSizeMultiplier={1}>
          {value}
        </Txt>
      </View>
      <View style={styles.caption}>
        <Txt variant="labelMd" color={colors.textMuted}>
          {caption}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gauge: { width: SIZE, height: SIZE - 14, alignSelf: 'center' },
  mark: { position: 'absolute', width: 36, height: 18, alignItems: 'center' },
  needle: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  point: {
    width: 0,
    height: 0,
    marginLeft: CENTER + HUB / 2 - 2,
    borderTopWidth: 4,
    borderBottomWidth: 4,
    borderLeftWidth: 20,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  hub: {
    position: 'absolute',
    left: CENTER - HUB / 2,
    top: CENTER - HUB / 2,
    width: HUB,
    height: HUB,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 8, alignItems: 'center' },
});

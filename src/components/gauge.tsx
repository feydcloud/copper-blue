import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Txt } from '@/components/text';
import { duration, easeOut } from '@/motion';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

const SIZE = 220;
const CENTER = SIZE / 2;
const ARC_RADIUS = 100;
const STROKE = 9;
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

/** One path for a run of tick marks, which is far cheaper to draw than a line for each. */
function ticksPath(from: number, to: number): string {
  let path = '';
  for (let i = from; i < to; i++) {
    const at = START + (SWEEP * i) / TICKS;
    const inner = pointAt(at, 53);
    const outer = pointAt(at, i % 6 === 0 ? 61 : 58);
    path += `M${inner.x} ${inner.y}L${outer.x} ${outer.y}`;
  }
  return path;
}

interface Props {
  value: number;
  max: number;
  /** Numbers printed around the dial. */
  marks: number[];
  caption: string;
  accessibilityLabel: string;
}

/**
 * A speedometer dial with the value in the middle. The drawings never change while it moves: the
 * colored arc is uncovered by turning views, so no frame has to paint it again.
 */
export function Gauge({ value, max, marks, caption, accessibilityLabel }: Props) {
  const { primary, art } = useTheme();
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const lit = share > 0 ? Math.floor(share * TICKS) + 1 : 0;
  const ends = [primary.bright, art[1]];

  // One value moves the arc and the needle, so they can't drift apart.
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(share, { duration: duration.gauge, easing: easeOut }));
  }, [progress, share]);
  const needle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${START + SWEEP * progress.get()}deg` }],
  }));
  // The round ends of the arc. They would leave a dot at zero.
  const startCap = useAnimatedStyle(() => ({ opacity: progress.get() > 0.002 ? 1 : 0 }));
  const endCap = useAnimatedStyle(() => {
    const angle = START + SWEEP * progress.get();
    return {
      opacity: progress.get() > 0.002 ? 1 : 0,
      // The arc's gradient runs from left to right.
      backgroundColor: interpolateColor(Math.cos((angle * Math.PI) / 180), [-1, 1], ends),
      transform: [{ rotate: `${angle}deg` }, { translateX: ARC_RADIUS }],
    };
  });

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.gauge}>
      <Svg width={SIZE} height={SIZE}>
        <Path
          d={ARC}
          stroke={colors.outlineStrong}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
        />
        <Path d={ticksPath(lit, TICKS + 1)} stroke={colors.outlineStrong} strokeWidth={1.5} />
        <Path d={ticksPath(0, lit)} stroke={primary.base} strokeWidth={1.5} />
      </Svg>
      <ArcHalf offset={0} progress={progress} />
      <ArcHalf offset={180} progress={progress} />
      <Animated.View
        style={[
          styles.cap,
          {
            backgroundColor: ends[0],
            transform: [{ rotate: `${START}deg` }, { translateX: ARC_RADIUS }],
          },
          startCap,
        ]}
      />
      <Animated.View style={[styles.cap, endCap]} />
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

/**
 * Half a turn of the colored arc, starting `offset` degrees along it. A fixed half circle keeps
 * the drawing inside its own part, and a second one turns with the needle to uncover it.
 */
function ArcHalf({ offset, progress }: { offset: 0 | 180; progress: SharedValue<number> }) {
  const { primary, art } = useTheme();
  const gradientId = `gauge${useId().replace(/\W/g, '')}`;
  const cover = useAnimatedStyle(() => {
    const angle = SWEEP * progress.get();
    const own = offset === 0 ? Math.min(angle, 180) : Math.max(angle, 180);
    return { transform: [{ rotate: `${own - 180 - offset}deg` }] };
  });
  // Turns the other way, so the drawing itself stands still.
  const drawing = useAnimatedStyle(() => {
    const angle = SWEEP * progress.get();
    const own = offset === 0 ? Math.min(angle, 180) : Math.max(angle, 180);
    return { transform: [{ rotate: `${360 - START - own}deg` }] };
  });
  return (
    <View style={[styles.half, { transform: [{ rotate: `${START + offset - 180}deg` }] }]}>
      <Animated.View style={[styles.half, cover]}>
        <Animated.View style={[styles.drawing, drawing]}>
          <Svg width={SIZE} height={SIZE}>
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={primary.bright} />
                <Stop offset="1" stopColor={art[1]} />
              </LinearGradient>
            </Defs>
            <Path d={ARC} stroke={`url(#${gradientId})`} strokeWidth={STROKE} fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  gauge: { width: SIZE, height: SIZE - 14, alignSelf: 'center' },
  // The upper half of the dial, which turns around the middle of the whole dial.
  half: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SIZE,
    height: CENTER,
    overflow: 'hidden',
    transformOrigin: [CENTER, CENTER, 0],
    pointerEvents: 'none',
  },
  drawing: { width: SIZE, height: SIZE },
  cap: {
    position: 'absolute',
    left: CENTER - STROKE / 2,
    top: CENTER - STROKE / 2,
    width: STROKE,
    height: STROKE,
    borderRadius: STROKE / 2,
  },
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

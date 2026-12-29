import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/state/app-state';
import { colors } from '@/theme';

const WIDTH = 150;
const HEIGHT = 64;
const PAD = 6;

interface Props {
  values: number[];
  /** The point to mark, such as today. */
  markIndex: number;
  /** Read out instead of the drawing. */
  label: string;
}

/** A small smooth line without axes, with one marked point. Nothing is drawn past the mark. */
export function Sparkline({ values, markIndex, label }: Props) {
  const { secondary } = useTheme();
  const highest = Math.max(...values, 1);
  const points = values.slice(0, markIndex + 1).map((value, i) => ({
    x: PAD + (i / (values.length - 1)) * (WIDTH - PAD * 2),
    y: HEIGHT - PAD - (value / highest) * (HEIGHT - PAD * 2),
  }));
  const line = points
    .map(({ x, y }, i) => {
      if (i === 0) return `M${x} ${y}`;
      const last = points[i - 1];
      const middle = (last.x + x) / 2;
      return `C${middle} ${last.y} ${middle} ${y} ${x} ${y}`;
    })
    .join(' ');
  const mark = points[points.length - 1];

  return (
    <Svg width={WIDTH} height={HEIGHT} accessibilityLabel={label}>
      <Path
        d={`M${PAD} ${HEIGHT - PAD}H${WIDTH - PAD}`}
        stroke={colors.outlineStrong}
        strokeWidth={1}
        strokeDasharray="2 5"
      />
      <Path d={line} stroke={colors.text} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Circle cx={mark.x} cy={mark.y} r={5} fill={secondary.base} />
    </Svg>
  );
}

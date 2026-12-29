import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

/** The accent gradient with soft waves. Fills its parent, which has to clip it. */
export function Art() {
  const { art } = useTheme();
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.art,
        {
          backgroundColor: art[0],
          backgroundImage: `linear-gradient(160deg, ${art[1]}, ${art[0]})`,
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 350 240" preserveAspectRatio="xMidYMid slice">
        <Path
          d="M350 20C300 30 318 78 284 96C250 114 262 158 214 166C166 174 176 214 120 240H350Z"
          fill="#FFFFFF"
          opacity={0.1}
        />
        <Path
          d="M350 78C322 84 336 122 306 134C276 146 290 186 250 194C214 201 214 226 184 240H350Z"
          fill="#FFFFFF"
          opacity={0.12}
        />
        <Path
          d="M66 0C60 34 104 26 116 52C128 78 178 70 190 40C197 22 232 24 236 0Z"
          fill="#FFFFFF"
          opacity={0.07}
        />
        <Path
          d="M0 168C30 160 40 190 66 194C92 198 88 226 108 240H0Z"
          fill="#000000"
          opacity={0.1}
        />
      </Svg>
    </View>
  );
}

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** The standout card of a screen. Use one at most. */
export function ArtCard({ children, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      <Art />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { pointerEvents: 'none' },
  card: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    padding: 18,
    gap: space.md,
  },
});

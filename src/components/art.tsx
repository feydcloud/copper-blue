import type { ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

const waves: ImageSourcePropType = require('../../assets/images/waves.png');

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
      <Image source={waves} resizeMode="cover" fadeDuration={0} style={styles.waves} />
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
  waves: { width: '100%', height: '100%' },
  card: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    padding: 18,
    gap: space.md,
  },
});

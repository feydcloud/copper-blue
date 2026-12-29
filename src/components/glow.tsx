import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/state/app-state';

/** The light in the top right corner of every screen. It stays put while the page scrolls. */
export function Glow() {
  const { light, wash, surface } = useTheme().glow;
  return (
    <View
      style={[
        styles.glow,
        {
          backgroundImage: [
            `radial-gradient(circle at 100% 0%, ${light}A6 0px, ${light}4D 100px, ${light}00 260px)`,
            `linear-gradient(180deg, ${wash} 0%, ${wash}B3 35%, ${surface}00 100%)`,
          ].join(', '),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 480,
    pointerEvents: 'none',
  },
});

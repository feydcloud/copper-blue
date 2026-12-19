import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Segmented } from '@/components/segmented';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { updateProfile, type ProfilePatch } from '@/db/helpers';
import type { ThemeAccent } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, radius, space, themes } from '@/theme';

const POSITIONS = [
  { value: 'bottom', label: 'Bottom' },
  { value: 'top', label: 'Top' },
] as const;
const MODELS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

export function AppearancePanel() {
  const { profile, run } = useApp();
  const update = (patch: ProfilePatch) => run((db) => updateProfile(db, patch));
  return (
    <>
      <Card>
        <Txt variant="labelMd" color={colors.textMuted}>
          Color / Theme Accent
        </Txt>
        <View accessibilityRole="radiogroup" style={styles.grid}>
          {(Object.keys(themes) as ThemeAccent[]).map((id) => {
            const { label, primary, secondary } = themes[id];
            const isActive = profile.themeAccent === id;
            return (
              <Tap
                key={id}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ checked: isActive }}
                onPress={() => update({ themeAccent: id })}
                style={[styles.theme, isActive && { borderColor: primary.base }]}
              >
                <View style={styles.swatches}>
                  <View style={[styles.swatch, { backgroundColor: primary.base }]} />
                  <View style={[styles.swatch, { backgroundColor: secondary.base }]} />
                </View>
                <Txt variant="labelMd">{label}</Txt>
              </Tap>
            );
          })}
        </View>
      </Card>
      <Card>
        <Txt variant="labelMd" color={colors.textMuted}>
          Navigation Position
        </Txt>
        <Segmented
          label="Navigation position"
          options={POSITIONS}
          value={profile.navPosition}
          onChange={(navPosition) => update({ navPosition })}
        />
      </Card>
      <Card>
        <Txt variant="labelMd" color={colors.textMuted}>
          Anatomy Model
        </Txt>
        <Segmented
          label="Anatomy model"
          options={MODELS}
          value={profile.anatomyModel}
          onChange={(anatomyModel) => update({ anatomyModel })}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  theme: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.panel,
  },
  swatches: { flexDirection: 'row', gap: 6 },
  swatch: { flex: 1, height: 24, borderRadius: radius.sm },
});

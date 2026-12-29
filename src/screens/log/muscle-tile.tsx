import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Art } from '@/components/art';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { MUSCLES, type MuscleId } from '@/db/schema';
import { useTheme } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

interface Props {
  /** Null for full body exercises. */
  muscle: MuscleId | null;
  done: number;
  total: number;
  /** Logs what is left, or takes everything back if nothing is. */
  onToggle: (muscle: MuscleId | null, isDone: boolean) => void;
}

/** Logs every set of a muscle with one tap, and undoes it with another. */
export const MuscleTile = memo(function MuscleTile({ muscle, done, total, onToggle }: Props) {
  const { primary } = useTheme();
  const label = muscle ? MUSCLES[muscle].label : 'Full Body';
  const isDone = done === total;
  return (
    <View style={styles.cell}>
      <Tap
        accessibilityLabel={
          isDone
            ? `${label}, all sets logged. Tap to undo`
            : `Log all ${label} sets, ${total - done} left`
        }
        onPress={() => onToggle(muscle, isDone)}
        style={styles.tile}
      >
        <View style={styles.top}>
          <Art />
          <Txt variant="titleMd" numberOfLines={1}>
            {label}
          </Txt>
          <View style={styles.row}>
            <Txt
              variant="labelSm"
              color={primary.onContainer}
              numberOfLines={1}
              style={styles.grow}
            >
              {done} / {total} sets
            </Txt>
            {isDone && <Icon name="undo" size={14} color={primary.onContainer} />}
          </View>
        </View>
        <View style={[styles.row, styles.action]}>
          <Icon
            name={isDone ? 'check-circle' : 'done-all'}
            size={16}
            color={isDone ? colors.success : primary.bright}
          />
          <Txt variant="labelSm" numberOfLines={1} style={styles.grow}>
            {isDone ? 'Logged' : `Log ${total - done}`}
          </Txt>
        </View>
      </Tap>
    </View>
  );
});

const styles = StyleSheet.create({
  grow: { flex: 1 },
  cell: { width: `${100 / 3}%`, padding: 4 },
  tile: {
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    backgroundColor: colors.input,
  },
  top: { gap: 2, padding: space.md, paddingBottom: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  action: { paddingHorizontal: space.md, paddingVertical: 10 },
});

import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { Txt } from '@/components/text';
import { colors, radius, space } from '@/theme';

/** Returns a copy with the item at `index` moved by `offset` places. */
export function moveItem<T>(items: T[], index: number, offset: 1 | -1): T[] {
  const next = [...items];
  [next[index], next[index + offset]] = [next[index + offset], next[index]];
  return next;
}

interface Props<T extends string> {
  items: T[];
  labels: Record<string, string>;
  onChange: (items: T[]) => void;
}

/** A list whose items move up and down with buttons. */
export function ReorderList<T extends string>({ items, labels, onChange }: Props<T>) {
  return (
    <View style={styles.list}>
      {items.map((item, i) => (
        <View key={item} style={styles.row}>
          <Icon name="drag-indicator" color={colors.textFaint} />
          <Txt variant="labelLg" style={styles.label}>
            {labels[item] ?? item}
          </Txt>
          <IconButton
            icon="arrow-upward"
            label={`Move ${labels[item]} up`}
            size={36}
            disabled={i === 0}
            onPress={() => onChange(moveItem(items, i, -1))}
          />
          <IconButton
            icon="arrow-downward"
            label={`Move ${labels[item]} down`}
            size={36}
            disabled={i === items.length - 1}
            onPress={() => onChange(moveItem(items, i, 1))}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
  },
  label: { flex: 1 },
});

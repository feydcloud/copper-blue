import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

interface Props {
  value: number | null;
  onChange: (splitId: number) => void;
  /** Adds an edit button to each split. */
  onEdit?: (splitId: number) => void;
}

/** All splits as a list of radio cards. */
export function SplitOptions({ value, onChange, onEdit }: Props) {
  const { splits, theme } = useApp();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Workout split" style={styles.list}>
      {splits.map((split) => {
        const isActive = split.id === value;
        return (
          <View
            key={split.id}
            style={[
              styles.card,
              isActive && {
                borderColor: theme.primary.base,
                backgroundColor: theme.primary.container,
              },
            ]}
          >
            <Tap
              accessibilityRole="radio"
              accessibilityLabel={`${split.name}, ${split.description}`}
              accessibilityState={{ checked: isActive }}
              onPress={() => onChange(split.id)}
              style={styles.main}
            >
              <View style={styles.text}>
                <Txt variant="titleMd">{split.name}</Txt>
                {split.description !== '' && (
                  <Txt color={isActive ? theme.primary.onContainer : colors.textMuted}>
                    {split.description}
                  </Txt>
                )}
              </View>
              <Icon
                name={isActive ? 'check-circle' : 'radio-button-unchecked'}
                size={22}
                color={isActive ? theme.primary.bright : colors.textFaint}
              />
            </Tap>
            {onEdit && (
              <Tap
                accessibilityLabel={`Edit ${split.name}`}
                onPress={() => onEdit(split.id)}
                style={styles.edit}
              >
                <Icon name="edit" size={18} color={colors.textMuted} />
              </Tap>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  card: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.card,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
  },
  text: { flex: 1, gap: 2 },
  edit: { width: 48, alignItems: 'center', justifyContent: 'center' },
});

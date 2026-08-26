import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';

export type SegmentOption<T extends string> = {
  label: string;
  value: T;
};

type SegmentedControlProps<T extends string> = {
  label?: string;
  options: readonly SegmentOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
};

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  error,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={[styles.segment, selected ? styles.segmentSelected : null]}
            >
              <Text style={[styles.segmentLabel, selected ? styles.segmentLabelSelected : null]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: tokens.space.xs },
  label: { ...typography.label, color: tokens.color.textSecondary },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space.sm },
  segment: {
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.surfaceAlt,
    borderWidth: 1,
    borderColor: tokens.color.border,
  },
  segmentSelected: {
    backgroundColor: tokens.color.primary,
    borderColor: tokens.color.primary,
  },
  segmentLabel: { ...typography.label, color: tokens.color.textSecondary },
  segmentLabelSelected: { color: tokens.color.onPrimary },
  error: { ...typography.label, color: tokens.color.danger },
});

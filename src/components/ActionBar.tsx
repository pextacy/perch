import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';
import type { SwipeDir } from '../types/domain';

type ActionBarProps = {
  onAction: (direction: SwipeDir) => void;
  disabled?: boolean;
  /** Remaining daily priority swipes (F12). When 0, the priority button is disabled. */
  priorityRemaining?: number;
};

// Mirrors the swipe gestures (DOCS §11): pass ✕ / priority ★ / interested ✓.
export function ActionBar({ onAction, disabled = false, priorityRemaining }: ActionBarProps) {
  const priorityExhausted = priorityRemaining === 0;
  return (
    <View style={styles.bar}>
      <ActionButton
        label="Pass"
        symbol="✕"
        color={tokens.color.danger}
        fill={tokens.color.dangerSoft}
        disabled={disabled}
        onPress={() => onAction('left')}
      />
      <View style={styles.priorityGroup}>
        <ActionButton
          label={
            priorityRemaining != null
              ? `Priority interest, ${priorityRemaining} left today`
              : 'Priority interest'
          }
          symbol="★"
          color={tokens.color.accent}
          fill={tokens.color.accentSoft}
          size={64}
          disabled={disabled || priorityExhausted}
          onPress={() => onAction('up')}
        />
        {priorityRemaining != null ? (
          <Text style={styles.priorityCount}>
            {priorityExhausted ? 'None left today' : `${priorityRemaining} left`}
          </Text>
        ) : null}
      </View>
      <ActionButton
        label="Interested"
        symbol="✓"
        color={tokens.color.success}
        fill={tokens.color.successSoft}
        disabled={disabled}
        onPress={() => onAction('right')}
      />
    </View>
  );
}

function ActionButton({
  label,
  symbol,
  color,
  fill,
  onPress,
  disabled,
  size = 56,
}: {
  label: string;
  symbol: string;
  color: string;
  fill: string;
  onPress: () => void;
  disabled: boolean;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: color,
          backgroundColor: fill,
        },
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.symbol, { color }]}>{symbol}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space.xl,
    paddingVertical: tokens.space.md,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.color.bg,
    borderWidth: 2,
    shadowColor: tokens.color.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  symbol: { fontSize: 26, fontWeight: '800' },
  priorityGroup: { alignItems: 'center', gap: tokens.space.xs },
  priorityCount: {
    fontSize: 11,
    fontWeight: '600',
    color: tokens.color.textFaint,
  },
});

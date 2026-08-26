import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
};

const bg: Record<ButtonVariant, string> = {
  primary: tokens.color.primary,
  secondary: tokens.color.surfaceAlt,
  danger: tokens.color.danger,
};
const fg: Record<ButtonVariant, string> = {
  primary: tokens.color.onPrimary,
  secondary: tokens.color.textPrimary,
  danger: tokens.color.onPrimary,
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg[variant] },
        variant === 'secondary' ? styles.secondary : styles.elevated,
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} />
      ) : (
        <Text style={[styles.label, { color: fg[variant] }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: tokens.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: tokens.space.lg,
  },
  // Filled variants sit on a single flat shadow for quiet elevation (never a gradient).
  elevated: {
    shadowColor: tokens.color.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  secondary: { borderWidth: 1, borderColor: tokens.color.border },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.5 },
  label: { ...typography.body, fontWeight: '700', letterSpacing: 0.2 },
});

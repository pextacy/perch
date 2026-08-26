import { type ComponentProps, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';

type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  hint?: string;
} & Pick<
  ComponentProps<typeof TextInput>,
  'keyboardType' | 'secureTextEntry' | 'autoCapitalize' | 'autoComplete' | 'multiline' | 'editable'
>;

export function TextField({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  hint,
  ...input
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          input.multiline ? styles.multiline : null,
          focused ? styles.inputFocused : null,
          error ? styles.inputError : null,
        ]}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        placeholderTextColor={tokens.color.textFaint}
        {...input}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: tokens.space.xs },
  label: { ...typography.label, color: tokens.color.textSecondary },
  input: {
    ...typography.body,
    color: tokens.color.textPrimary,
    backgroundColor: tokens.color.surface,
    borderWidth: 1.5,
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.md,
    minHeight: 50,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputFocused: { borderColor: tokens.color.primary, backgroundColor: tokens.color.bg },
  inputError: { borderColor: tokens.color.danger },
  error: { ...typography.label, color: tokens.color.danger },
  hint: { ...typography.label, color: tokens.color.textFaint },
});

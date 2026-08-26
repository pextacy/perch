import { StyleSheet, Switch, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';

type SwitchRowProps = {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  hint?: string;
};

export function SwitchRow({ label, value, onValueChange, hint }: SwitchRowProps) {
  return (
    <View style={styles.container}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: tokens.color.primary, false: tokens.color.border }}
        thumbColor={tokens.color.bg}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.space.md,
  },
  text: { flex: 1, gap: 2 },
  label: { ...typography.body, color: tokens.color.textPrimary },
  hint: { ...typography.label, color: tokens.color.textFaint },
});

import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';

// Solid-color fit indicator (DOCS §11). The ring color encodes the tier of the
// REAL computed fit value (never faked); the number is the exact computeFit output.
type Tier = { ring: string; fill: string; ink: string };

function fitTier(value: number): Tier {
  if (value >= 75)
    return {
      ring: tokens.color.success,
      fill: tokens.color.successSoft,
      ink: tokens.color.successInk,
    };
  if (value >= 50)
    return {
      ring: tokens.color.accent,
      fill: tokens.color.accentSoft,
      ink: tokens.color.accentInk,
    };
  return { ring: tokens.color.danger, fill: tokens.color.dangerSoft, ink: tokens.color.dangerInk };
}

type FitRingProps = {
  value: number;
  size?: number;
};

export function FitRing({ value, size = 64 }: FitRingProps) {
  const stroke = Math.max(3, Math.round(size * 0.06));
  const tier = fitTier(value);
  return (
    <View
      accessible
      accessibilityLabel={`Fit ${value} out of 100`}
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: stroke,
          borderColor: tier.ring,
          backgroundColor: tier.fill,
        },
      ]}
    >
      <Text style={[styles.value, { color: tier.ink }]}>{value}</Text>
      <Text style={[styles.label, { color: tier.ink }]}>FIT</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 20, fontWeight: '800', lineHeight: 22, letterSpacing: -0.5 },
  label: { fontSize: 9, fontWeight: '800', letterSpacing: 1.5, opacity: 0.75 },
});

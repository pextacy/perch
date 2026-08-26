import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';

type BadgeTone = 'neutral' | 'success' | 'danger' | 'accent' | 'primary';

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
};

// Tinted pill: a pale `Soft` fill with dark `Ink` text and a faint same-hue dot.
// Reads as a calm status chip rather than a loud solid block (DOCS.md §11).
const toneBg: Record<BadgeTone, string> = {
  neutral: tokens.color.surfaceAlt,
  success: tokens.color.successSoft,
  danger: tokens.color.dangerSoft,
  accent: tokens.color.accentSoft,
  primary: tokens.color.primarySoft,
};

const toneFg: Record<BadgeTone, string> = {
  neutral: tokens.color.textSecondary,
  success: tokens.color.successInk,
  danger: tokens.color.dangerInk,
  accent: tokens.color.accentInk,
  primary: tokens.color.primaryDark,
};

const toneDot: Record<BadgeTone, string> = {
  neutral: tokens.color.textFaint,
  success: tokens.color.success,
  danger: tokens.color.danger,
  accent: tokens.color.accent,
  primary: tokens.color.primary,
};

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: toneBg[tone] }]}>
      <View style={[styles.dot, { backgroundColor: toneDot[tone] }]} />
      <Text style={[styles.label, { color: toneFg[tone] }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.xs + 2,
    paddingHorizontal: tokens.space.sm + 2,
    paddingVertical: tokens.space.xs + 1,
    borderRadius: tokens.radius.pill,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: tokens.radius.pill },
  label: { ...typography.label, letterSpacing: 0.2 },
});

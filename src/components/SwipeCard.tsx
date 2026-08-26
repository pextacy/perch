import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';
import { Badge } from './Badge';
import { FitRing } from './FitRing';

export type CardFact = { label: string; value: string };

type SwipeCardProps = {
  title: string;
  subtitle?: string;
  fit: number;
  facts: CardFact[];
  skills: string[];
  /** Employer responsiveness signal (F11), e.g. "Replies in ~2h". */
  responseLabel?: string | null;
};

const MAX_SKILLS = 10;

// Presentational card for jobs (seeker deck) and candidates (employer deck).
// No gradients; candidate cards never include a photo (PRD §6, CLAUDE §0).
export function SwipeCard({ title, subtitle, fit, facts, skills, responseLabel }: SwipeCardProps) {
  const shown = skills.slice(0, MAX_SKILLS);
  const extra = skills.length - shown.length;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          {responseLabel ? (
            <View style={styles.responseBadge}>
              <Badge label={responseLabel} tone="success" />
            </View>
          ) : null}
        </View>
        <FitRing value={fit} />
      </View>

      <View style={styles.facts}>
        {facts.map((fact, i) => (
          <View key={fact.label} style={[styles.factRow, i > 0 ? styles.factDivider : null]}>
            <Text style={styles.factLabel}>{fact.label}</Text>
            <Text style={styles.factValue} numberOfLines={1}>
              {fact.value}
            </Text>
          </View>
        ))}
      </View>

      {shown.length > 0 ? (
        <View style={styles.skills}>
          {shown.map((skill) => (
            <View key={skill} style={styles.chip}>
              <Text style={styles.chipText}>{skill}</Text>
            </View>
          ))}
          {extra > 0 ? (
            <View style={styles.chip}>
              <Text style={styles.chipText}>+{extra}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: tokens.color.bg,
    borderRadius: tokens.radius.xl,
    borderWidth: 1,
    borderColor: tokens.color.border,
    padding: tokens.space.lg,
    gap: tokens.space.lg,
    // Flat elevation — single solid shadow color, never a gradient.
    shadowColor: tokens.color.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 5,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.space.md },
  headerText: { flex: 1, gap: tokens.space.xs },
  responseBadge: { marginTop: tokens.space.xs },
  title: { ...typography.display, color: tokens.color.textPrimary },
  subtitle: { ...typography.body, color: tokens.color.textSecondary },
  // Inset spec sheet — a quiet panel with hairline-divided rows (field-guide feel).
  facts: {
    backgroundColor: tokens.color.surface,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space.md,
  },
  factRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.space.md,
    paddingVertical: tokens.space.sm + 2,
  },
  factDivider: { borderTopWidth: 1, borderTopColor: tokens.color.border },
  factLabel: { ...typography.label, color: tokens.color.textFaint },
  factValue: {
    ...typography.body,
    fontWeight: '600',
    color: tokens.color.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space.sm },
  chip: {
    backgroundColor: tokens.color.primarySoft,
    borderRadius: tokens.radius.pill,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.xs + 1,
  },
  chipText: { ...typography.label, color: tokens.color.primaryDark },
});

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';
import { BrandMark } from './BrandMark';

type EmptyStateProps = {
  title: string;
  message?: string;
  action?: ReactNode;
};

// The "no data" surface used everywhere instead of mock data (CLAUDE.md §0.2).
// The perch mark over a soft disc keeps an empty screen feeling like part of the
// product — an invitation to act, not a blank.
export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.disc}>
        <BrandMark size={44} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: tokens.space.xl,
    gap: tokens.space.sm,
  },
  disc: {
    width: 84,
    height: 84,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: tokens.space.md,
  },
  title: { ...typography.title, color: tokens.color.textPrimary, textAlign: 'center' },
  message: {
    ...typography.body,
    color: tokens.color.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  action: { marginTop: tokens.space.md },
});

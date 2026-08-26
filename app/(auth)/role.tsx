import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { createProfile } from '../../src/api/profiles';
import { Screen } from '../../src/components/Screen';
import { useSessionStore } from '../../src/hooks/useSession';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';
import type { UserRole } from '../../src/types/domain';

const OPTIONS: { role: UserRole; title: string; body: string }[] = [
  {
    role: 'seeker',
    title: "I'm looking for a job",
    body: 'Swipe roles, match, and chat with employers.',
  },
  { role: 'employer', title: "I'm hiring", body: 'Post roles and swipe interested candidates.' },
];

export default function RoleScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);

  const mutation = useMutation({
    mutationFn: (role: UserRole) => createProfile(userId as string, role),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
      router.replace('/');
    },
  });

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Welcome</Text>
        <Text style={styles.title}>How will you use Perch?</Text>
        <Text style={styles.subtitle}>You can only pick one — it sets up your experience.</Text>
      </View>

      <View style={styles.options}>
        {OPTIONS.map((option) => (
          <Pressable
            key={option.role}
            accessibilityRole="button"
            disabled={mutation.isPending}
            onPress={() => mutation.mutate(option.role)}
            style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
          >
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>{option.title}</Text>
              <Text style={styles.cardBody}>{option.body}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>

      {mutation.isError ? (
        <Text style={styles.error}>
          {mutation.error instanceof Error ? mutation.error.message : 'Could not save your choice'}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: tokens.space.xs, marginTop: tokens.space.lg, marginBottom: tokens.space.xl },
  eyebrow: { ...typography.eyebrow, color: tokens.color.primary },
  title: { ...typography.hero, color: tokens.color.textPrimary },
  subtitle: { ...typography.body, color: tokens.color.textSecondary },
  options: { gap: tokens.space.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    backgroundColor: tokens.color.surface,
    borderWidth: 1,
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.lg,
    padding: tokens.space.lg,
  },
  cardPressed: { borderColor: tokens.color.primary, backgroundColor: tokens.color.primarySoft },
  cardText: { flex: 1, gap: tokens.space.xs },
  cardTitle: { ...typography.title, color: tokens.color.textPrimary },
  cardBody: { ...typography.body, color: tokens.color.textSecondary },
  chevron: { ...typography.hero, color: tokens.color.primary, fontWeight: '700' },
  error: { ...typography.label, color: tokens.color.danger, marginTop: tokens.space.md },
});

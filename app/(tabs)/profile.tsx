import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { deleteAccount } from '../../src/api/account';
import { signOut } from '../../src/api/auth';
import { getMyCompany } from '../../src/api/companies';
import { getMySeekerProfile } from '../../src/api/seekerProfiles';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Screen } from '../../src/components/Screen';
import { useProfile } from '../../src/hooks/useProfile';
import { useSessionStore } from '../../src/hooks/useSession';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);
  const email = useSessionStore((s) => s.session?.user.email);
  const phone = useSessionStore((s) => s.session?.user.phone);
  const profile = useProfile();
  const role = profile.data?.role;

  const seeker = useQuery({
    queryKey: ['seekerProfile', userId],
    queryFn: () => getMySeekerProfile(userId as string),
    enabled: Boolean(userId) && role === 'seeker',
  });
  const company = useQuery({
    queryKey: ['company', userId],
    queryFn: () => getMyCompany(userId as string),
    enabled: Boolean(userId) && role === 'employer',
  });

  const signOutMutation = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.clear();
      router.replace('/');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.clear();
      router.replace('/');
    },
  });

  const confirmDelete = () => {
    Alert.alert(
      'Delete account',
      'This permanently deletes your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ],
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Account</Text>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.account}>{email ?? phone ?? 'Signed in'}</Text>
      </View>

      {role === 'seeker' ? (
        <View style={styles.card}>
          <View style={styles.cardText}>
            <Text style={styles.cardLabel}>Your profile</Text>
            <Text style={styles.cardValue} numberOfLines={1}>
              {seeker.data?.headline ?? '—'}
            </Text>
          </View>
          <Button
            title="Edit"
            variant="secondary"
            onPress={() => router.push('/profile/edit-seeker')}
          />
        </View>
      ) : role === 'employer' ? (
        <View style={styles.card}>
          <View style={styles.cardText}>
            <View style={styles.cardLabelRow}>
              <Text style={styles.cardLabel}>Your company</Text>
              <Badge
                label={company.data?.verified ? 'Verified' : 'Pending'}
                tone={company.data?.verified ? 'success' : 'neutral'}
              />
            </View>
            <Text style={styles.cardValue} numberOfLines={1}>
              {company.data?.name ?? '—'}
            </Text>
            {company.data && !company.data.verified ? (
              <Text
                style={styles.refresh}
                onPress={() => queryClient.invalidateQueries({ queryKey: ['company', userId] })}
              >
                Check verification status
              </Text>
            ) : null}
          </View>
          <Button
            title="Edit"
            variant="secondary"
            onPress={() => router.push('/profile/edit-company')}
          />
        </View>
      ) : null}

      <View style={styles.spacer} />

      {signOutMutation.isError || deleteMutation.isError ? (
        <Text style={styles.error}>
          {(signOutMutation.error ?? deleteMutation.error) instanceof Error
            ? (signOutMutation.error ?? deleteMutation.error)?.message
            : 'Something went wrong'}
        </Text>
      ) : null}
      <Button
        title="Sign out"
        variant="secondary"
        loading={signOutMutation.isPending}
        onPress={() => signOutMutation.mutate()}
      />
      <Button
        title="Delete account"
        variant="danger"
        loading={deleteMutation.isPending}
        onPress={confirmDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: tokens.space.xs, marginTop: tokens.space.lg },
  eyebrow: { ...typography.eyebrow, color: tokens.color.primary },
  title: { ...typography.hero, color: tokens.color.textPrimary },
  account: { ...typography.body, color: tokens.color.textSecondary },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.space.md,
    backgroundColor: tokens.color.surface,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.color.border,
    padding: tokens.space.md,
    marginTop: tokens.space.lg,
  },
  cardText: { flex: 1, gap: tokens.space.xs },
  cardLabelRow: { flexDirection: 'row', alignItems: 'center', gap: tokens.space.sm },
  cardLabel: { ...typography.label, color: tokens.color.textFaint },
  cardValue: { ...typography.title, color: tokens.color.textPrimary },
  refresh: { ...typography.label, color: tokens.color.primary, marginTop: tokens.space.xs },
  spacer: { flex: 1 },
  error: {
    ...typography.label,
    color: tokens.color.danger,
    marginBottom: tokens.space.sm,
    textAlign: 'center',
  },
});

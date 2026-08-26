import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMySeekerProfile, upsertSeekerProfile } from '../../src/api/seekerProfiles';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { SeekerProfileForm } from '../../src/features/profile/SeekerProfileForm';
import { fromProfile, toInput, type SeekerForm } from '../../src/features/profile/seekerForm';
import { useSessionStore } from '../../src/hooks/useSession';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function EditSeekerScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);

  const profile = useQuery({
    queryKey: ['seekerProfile', userId],
    queryFn: () => getMySeekerProfile(userId as string),
    enabled: Boolean(userId),
  });

  const mutation = useMutation({
    mutationFn: (values: SeekerForm) => upsertSeekerProfile(userId as string, toInput(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['seekerProfile', userId] });
      router.back();
    },
  });

  if (profile.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loading />
      </SafeAreaView>
    );
  }
  if (profile.isError || !profile.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          title="Couldn't load your profile"
          message={profile.error instanceof Error ? profile.error.message : 'Please try again.'}
          action={<Button title="Close" variant="secondary" onPress={() => router.back()} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Edit profile</Text>
          </View>
          <SeekerProfileForm
            defaultValues={fromProfile(profile.data)}
            submitLabel="Save"
            pending={mutation.isPending}
            error={mutation.error}
            onSubmit={(values) => mutation.mutate(values)}
          />
          <Button title="Cancel" variant="secondary" onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  content: { padding: tokens.space.lg, gap: tokens.space.md, paddingBottom: tokens.space.xxl },
  header: { marginTop: tokens.space.sm, marginBottom: tokens.space.sm },
  title: { ...typography.display, color: tokens.color.textPrimary },
});

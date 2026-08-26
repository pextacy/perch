import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { upsertSeekerProfile } from '../../src/api/seekerProfiles';
import { SeekerProfileForm } from '../../src/features/profile/SeekerProfileForm';
import { defaultSeekerForm, toInput, type SeekerForm } from '../../src/features/profile/seekerForm';
import { useSessionStore } from '../../src/hooks/useSession';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function OnboardingSeekerScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);

  const mutation = useMutation({
    mutationFn: (values: SeekerForm) => upsertSeekerProfile(userId as string, toInput(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['seekerProfile', userId] });
      router.replace('/');
    },
  });

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Set up · Seeker</Text>
            <Text style={styles.title}>Your profile</Text>
            <Text style={styles.subtitle}>
              Skills and experience lead — no profile photo, ever.
            </Text>
          </View>
          <SeekerProfileForm
            defaultValues={defaultSeekerForm}
            submitLabel="Finish"
            pending={mutation.isPending}
            error={mutation.error}
            onSubmit={(values) => mutation.mutate(values)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  content: { padding: tokens.space.lg, gap: tokens.space.md, paddingBottom: tokens.space.xxl },
  header: { gap: tokens.space.xs, marginTop: tokens.space.sm, marginBottom: tokens.space.sm },
  eyebrow: { ...typography.eyebrow, color: tokens.color.primary },
  title: { ...typography.hero, color: tokens.color.textPrimary },
  subtitle: { ...typography.body, color: tokens.color.textSecondary },
});

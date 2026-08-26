import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyCompany } from '../../src/api/companies';
import { createJob } from '../../src/api/jobs';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { JobForm } from '../../src/features/jobs/JobForm';
import { defaultJobForm, toInput, type JobFormValues } from '../../src/features/jobs/jobModel';
import { useSessionStore } from '../../src/hooks/useSession';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function NewJobScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);

  const company = useQuery({
    queryKey: ['company', userId],
    queryFn: () => getMyCompany(userId as string),
    enabled: Boolean(userId),
  });

  // Job creation has no unique-key backstop, so a double-tap in the brief window
  // before `isPending` flips would create two jobs. A synchronous ref closes that race.
  const submittingRef = useRef(false);
  const mutation = useMutation({
    mutationFn: (values: JobFormValues) => createJob(company.data?.id as string, toInput(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['activity'] });
      await queryClient.invalidateQueries({ queryKey: ['deck'] });
      router.back();
    },
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  function submit(values: JobFormValues) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    mutation.mutate(values);
  }

  if (company.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loading />
      </SafeAreaView>
    );
  }
  if (!company.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          title="Create your company first"
          message="You need a company before you can post a role."
          action={<Button title="Close" variant="secondary" onPress={() => router.back()} />}
        />
      </SafeAreaView>
    );
  }
  if (!company.data.verified) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          title="Verification required"
          message="Your company must be verified before you can post a role. We verify employers (corporate email or tax ID) first."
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
            <Text style={styles.title}>Post a role</Text>
          </View>
          <JobForm
            defaultValues={defaultJobForm}
            submitLabel="Post role"
            pending={mutation.isPending}
            error={mutation.error}
            onSubmit={submit}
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

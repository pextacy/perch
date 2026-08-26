import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getJob, updateJob } from '../../src/api/jobs';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { JobForm } from '../../src/features/jobs/JobForm';
import { fromJob, toInput, type JobFormValues } from '../../src/features/jobs/jobModel';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function EditJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const job = useQuery({
    queryKey: ['job', id],
    queryFn: () => getJob(id),
    enabled: Boolean(id),
  });

  const mutation = useMutation({
    mutationFn: (values: JobFormValues) => updateJob(id, toInput(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['activity'] });
      await queryClient.invalidateQueries({ queryKey: ['deck'] });
      await queryClient.invalidateQueries({ queryKey: ['job', id] });
      router.back();
    },
  });

  if (job.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loading />
      </SafeAreaView>
    );
  }
  if (job.isError || !job.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          title="Job not found"
          message={job.error instanceof Error ? job.error.message : 'This role is unavailable.'}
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
            <Text style={styles.title}>Edit role</Text>
            <Text style={styles.subtitle}>Set the status to pause or close this role.</Text>
          </View>
          <JobForm
            defaultValues={fromJob(job.data)}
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
  header: { marginTop: tokens.space.sm, marginBottom: tokens.space.sm, gap: tokens.space.xs },
  title: { ...typography.display, color: tokens.color.textPrimary },
  subtitle: { ...typography.body, color: tokens.color.textSecondary },
});

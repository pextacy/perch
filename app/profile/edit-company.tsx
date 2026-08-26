import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { getMyCompany, updateCompany } from '../../src/api/companies';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Loading } from '../../src/components/Loading';
import { TextField } from '../../src/components/TextField';
import { useSessionStore } from '../../src/hooks/useSession';
import { zodResolver } from '../../src/lib/zodResolver';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const companySchema = z.object({
  name: z.string().min(2, 'Enter your company name'),
  about: z.string(),
});
type CompanyForm = z.infer<typeof companySchema>;

export default function EditCompanyScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);

  const company = useQuery({
    queryKey: ['company', userId],
    queryFn: () => getMyCompany(userId as string),
    enabled: Boolean(userId),
  });

  if (company.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loading />
      </SafeAreaView>
    );
  }
  if (company.isError || !company.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          title="Couldn't load your company"
          message={company.error instanceof Error ? company.error.message : 'Please try again.'}
          action={<Button title="Close" variant="secondary" onPress={() => router.back()} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <CompanyEditor
      companyId={company.data.id}
      defaults={{ name: company.data.name, about: company.data.about ?? '' }}
      onSaved={() => {
        void queryClient.invalidateQueries({ queryKey: ['company', userId] });
        router.back();
      }}
      onCancel={() => router.back()}
    />
  );
}

function CompanyEditor({
  companyId,
  defaults,
  onSaved,
  onCancel,
}: {
  companyId: string;
  defaults: CompanyForm;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { control, handleSubmit } = useForm<CompanyForm>({
    resolver: zodResolver(companySchema),
    defaultValues: defaults,
  });

  const mutation = useMutation({
    mutationFn: (values: CompanyForm) =>
      updateCompany(companyId, { name: values.name.trim(), about: values.about.trim() || null }),
    onSuccess: onSaved,
  });

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Edit company</Text>
          </View>
          <Controller
            control={control}
            name="name"
            render={({ field, fieldState }) => (
              <TextField
                label="Company name"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="about"
            render={({ field, fieldState }) => (
              <TextField
                label="About (optional)"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                multiline
              />
            )}
          />
          {mutation.isError ? (
            <Text style={styles.error}>
              {mutation.error instanceof Error ? mutation.error.message : 'Could not save'}
            </Text>
          ) : null}
          <Button
            title="Save"
            loading={mutation.isPending}
            onPress={handleSubmit((values) => mutation.mutate(values))}
          />
          <Button title="Cancel" variant="secondary" onPress={onCancel} />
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
  error: { ...typography.label, color: tokens.color.danger },
});

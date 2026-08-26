import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { createCompany } from '../../src/api/companies';
import { Button } from '../../src/components/Button';
import { TextField } from '../../src/components/TextField';
import { useSessionStore } from '../../src/hooks/useSession';
import { zodResolver } from '../../src/lib/zodResolver';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const employerSchema = z.object({
  name: z.string().min(2, 'Enter your company name'),
  about: z.string(),
});
type EmployerForm = z.infer<typeof employerSchema>;

export default function OnboardingEmployerScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useSessionStore((s) => s.session?.user.id);

  const { control, handleSubmit } = useForm<EmployerForm>({
    resolver: zodResolver(employerSchema),
    defaultValues: { name: '', about: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: EmployerForm) =>
      createCompany(userId as string, {
        name: values.name.trim(),
        about: values.about.trim() || null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['company', userId] });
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
            <Text style={styles.eyebrow}>Set up · Employer</Text>
            <Text style={styles.title}>Your company</Text>
            <Text style={styles.subtitle}>Set up your company to start posting roles.</Text>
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
                placeholder="e.g. Nimbus Yazılım"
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
                placeholder="What does your company do?"
                multiline
              />
            )}
          />

          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>Verification required to post</Text>
            <Text style={styles.noticeBody}>
              We verify every employer (corporate email or tax ID) before your jobs go live. You can
              finish setup now — posting unlocks once your company is verified.
            </Text>
          </View>

          {mutation.isError ? (
            <Text style={styles.error}>
              {mutation.error instanceof Error ? mutation.error.message : 'Could not save'}
            </Text>
          ) : null}
          <Button
            title="Create company"
            loading={mutation.isPending}
            onPress={handleSubmit((values) => mutation.mutate(values))}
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
  notice: {
    backgroundColor: tokens.color.accentSoft,
    borderRadius: tokens.radius.md,
    padding: tokens.space.md,
    gap: tokens.space.xs,
  },
  noticeTitle: { ...typography.label, color: tokens.color.accentInk },
  noticeBody: { ...typography.label, color: tokens.color.accentInk, lineHeight: 17, opacity: 0.9 },
  error: { ...typography.label, color: tokens.color.danger },
});

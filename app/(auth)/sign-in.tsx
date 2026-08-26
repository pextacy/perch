import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import {
  requestPhoneOtp,
  signInWithPassword,
  signUpWithPassword,
  verifyPhoneOtp,
} from '../../src/api/auth';
import { BrandMark } from '../../src/components/BrandMark';
import { Button } from '../../src/components/Button';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { TextField } from '../../src/components/TextField';
import { zodResolver } from '../../src/lib/zodResolver';
import { tokens } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const emailSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
});
type EmailForm = z.infer<typeof emailSchema>;

const phoneSchema = z.object({
  phone: z.string().min(8, 'Enter your phone in +90… format'),
});
type PhoneForm = z.infer<typeof phoneSchema>;

const otpSchema = z.object({ token: z.string().min(4, 'Enter the code') });
type OtpForm = z.infer<typeof otpSchema>;

type Method = 'email' | 'phone';
type EmailMode = 'signIn' | 'signUp';

export default function SignInScreen() {
  const router = useRouter();
  const [method, setMethod] = useState<Method>('email');

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.mark}>
              <BrandMark size={56} />
            </View>
            <Text style={styles.eyebrow}>Perch · two-sided hiring</Text>
            <Text style={styles.title}>Find your perch</Text>
            <Text style={styles.subtitle}>Swipe roles, match, and start the conversation.</Text>
          </View>

          <SegmentedControl<Method>
            options={[
              { label: 'Email', value: 'email' },
              { label: 'Phone', value: 'phone' },
            ]}
            value={method}
            onChange={setMethod}
          />

          {method === 'email' ? (
            <EmailAuth onDone={() => router.replace('/')} />
          ) : (
            <PhoneAuth onDone={() => router.replace('/')} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function EmailAuth({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<EmailMode>('signIn');
  const { control, handleSubmit } = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: EmailForm) =>
      mode === 'signIn'
        ? signInWithPassword(values.email, values.password)
        : signUpWithPassword(values.email, values.password),
    onSuccess: onDone,
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label="Email"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="you@example.com"
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label="Password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            secureTextEntry
            autoCapitalize="none"
            placeholder="••••••"
          />
        )}
      />
      <FormError error={mutation.error} />
      <Button
        title={mode === 'signIn' ? 'Sign in' : 'Create account'}
        loading={mutation.isPending}
        onPress={handleSubmit((values) => mutation.mutate(values))}
      />
      <Button
        title={mode === 'signIn' ? 'Create a new account' : 'I already have an account'}
        variant="secondary"
        onPress={() => setMode((m) => (m === 'signIn' ? 'signUp' : 'signIn'))}
      />
    </View>
  );
}

function PhoneAuth({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'request' | 'verify'>('request');
  const [phone, setPhone] = useState('');

  const phoneForm = useForm<PhoneForm>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: '' },
  });
  const otpForm = useForm<OtpForm>({
    resolver: zodResolver(otpSchema),
    defaultValues: { token: '' },
  });

  const requestMutation = useMutation({
    mutationFn: (values: PhoneForm) => requestPhoneOtp(values.phone),
    onSuccess: (_data, values) => {
      setPhone(values.phone);
      setPhase('verify');
    },
  });
  const verifyMutation = useMutation({
    mutationFn: (values: OtpForm) => verifyPhoneOtp(phone, values.token),
    onSuccess: onDone,
  });

  if (phase === 'request') {
    return (
      <View style={styles.form}>
        <Controller
          control={phoneForm.control}
          name="phone"
          render={({ field, fieldState }) => (
            <TextField
              label="Phone"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              keyboardType="phone-pad"
              autoComplete="tel"
              placeholder="+90 5xx xxx xx xx"
            />
          )}
        />
        <FormError error={requestMutation.error} />
        <Button
          title="Send code"
          loading={requestMutation.isPending}
          onPress={phoneForm.handleSubmit((values) => requestMutation.mutate(values))}
        />
      </View>
    );
  }

  return (
    <View style={styles.form}>
      <Controller
        control={otpForm.control}
        name="token"
        render={({ field, fieldState }) => (
          <TextField
            label="Verification code"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            keyboardType="number-pad"
            autoComplete="sms-otp"
            placeholder="123456"
            hint={`Sent to ${phone}`}
          />
        )}
      />
      <FormError error={verifyMutation.error} />
      <Button
        title="Verify & continue"
        loading={verifyMutation.isPending}
        onPress={otpForm.handleSubmit((values) => verifyMutation.mutate(values))}
      />
      <Button
        title="Use a different number"
        variant="secondary"
        onPress={() => setPhase('request')}
      />
    </View>
  );
}

function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : 'Something went wrong';
  return <Text style={styles.error}>{message}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.color.bg },
  flex: { flex: 1 },
  content: { padding: tokens.space.lg, gap: tokens.space.lg },
  header: { gap: tokens.space.xs, marginTop: tokens.space.xxl, marginBottom: tokens.space.sm },
  mark: {
    width: 84,
    height: 84,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: tokens.space.md,
  },
  eyebrow: { ...typography.eyebrow, color: tokens.color.primary },
  title: { ...typography.hero, color: tokens.color.textPrimary },
  subtitle: { ...typography.body, color: tokens.color.textSecondary },
  form: { gap: tokens.space.md },
  error: { ...typography.label, color: tokens.color.danger },
});

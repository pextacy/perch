import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { SegmentedControl } from '../../components/SegmentedControl';
import { SwitchRow } from '../../components/SwitchRow';
import { TextField } from '../../components/TextField';
import { SENIORITY_OPTIONS, WORK_OPTIONS } from '../../lib/options';
import { zodResolver } from '../../lib/zodResolver';
import { tokens } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { seekerSchema, type SeekerForm } from './seekerForm';

type SeekerProfileFormProps = {
  defaultValues: SeekerForm;
  submitLabel: string;
  onSubmit: (values: SeekerForm) => void;
  pending: boolean;
  error: unknown;
};

export function SeekerProfileForm({
  defaultValues,
  submitLabel,
  onSubmit,
  pending,
  error,
}: SeekerProfileFormProps) {
  const { control, handleSubmit } = useForm<SeekerForm>({
    resolver: zodResolver(seekerSchema),
    defaultValues,
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="headline"
        render={({ field, fieldState }) => (
          <TextField
            label="Headline"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            placeholder="e.g. Junior Frontend Developer"
          />
        )}
      />
      <Controller
        control={control}
        name="skillsText"
        render={({ field, fieldState }) => (
          <TextField
            label="Skills"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            hint="Comma-separated, e.g. react, typescript, css"
            autoCapitalize="none"
          />
        )}
      />
      <Controller
        control={control}
        name="seniority"
        render={({ field, fieldState }) => (
          <SegmentedControl
            label="Seniority"
            options={SENIORITY_OPTIONS}
            value={field.value === '' ? null : field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="workPref"
        render={({ field, fieldState }) => (
          <SegmentedControl
            label="Work preference"
            options={WORK_OPTIONS}
            value={field.value === '' ? null : field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="experienceYears"
        render={({ field, fieldState }) => (
          <TextField
            label="Years of experience"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            keyboardType="number-pad"
            placeholder="0"
          />
        )}
      />

      <View style={styles.row}>
        <View style={styles.rowItem}>
          <Controller
            control={control}
            name="salaryMin"
            render={({ field, fieldState }) => (
              <TextField
                label="Salary min (TRY)"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                keyboardType="number-pad"
                placeholder="45000"
              />
            )}
          />
        </View>
        <View style={styles.rowItem}>
          <Controller
            control={control}
            name="salaryMax"
            render={({ field, fieldState }) => (
              <TextField
                label="Salary max (TRY)"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                keyboardType="number-pad"
                placeholder="65000"
              />
            )}
          />
        </View>
      </View>

      <Controller
        control={control}
        name="location"
        render={({ field, fieldState }) => (
          <TextField
            label="Location (optional)"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            placeholder="İstanbul"
          />
        )}
      />
      <Controller
        control={control}
        name="bio"
        render={({ field, fieldState }) => (
          <TextField
            label="Bio (optional)"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            placeholder="A sentence about what you do."
            multiline
          />
        )}
      />
      <Controller
        control={control}
        name="portfolioUrl"
        render={({ field, fieldState }) => (
          <TextField
            label="Portfolio / GitHub (optional)"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            keyboardType="url"
            autoCapitalize="none"
            placeholder="https://github.com/you"
          />
        )}
      />
      <Controller
        control={control}
        name="salaryVisible"
        render={({ field }) => (
          <SwitchRow
            label="Show my salary expectation"
            hint="Employers can see your range on your card."
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="isOpen"
        render={({ field }) => (
          <SwitchRow
            label="Open to work"
            hint="Appear in employer decks."
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />

      {error ? (
        <Text style={styles.error}>
          {error instanceof Error ? error.message : 'Could not save'}
        </Text>
      ) : null}
      <Button title={submitLabel} loading={pending} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: tokens.space.md },
  row: { flexDirection: 'row', gap: tokens.space.md },
  rowItem: { flex: 1 },
  error: { ...typography.label, color: tokens.color.danger },
});

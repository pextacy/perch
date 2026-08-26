import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { SegmentedControl } from '../../components/SegmentedControl';
import { TextField } from '../../components/TextField';
import { SENIORITY_OPTIONS, WORK_OPTIONS } from '../../lib/options';
import { zodResolver } from '../../lib/zodResolver';
import { tokens } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { EMPLOYMENT_OPTIONS, STATUS_OPTIONS, jobSchema, type JobFormValues } from './jobModel';

type JobFormProps = {
  defaultValues: JobFormValues;
  submitLabel: string;
  onSubmit: (values: JobFormValues) => void;
  pending: boolean;
  error: unknown;
};

export function JobForm({ defaultValues, submitLabel, onSubmit, pending, error }: JobFormProps) {
  const { control, handleSubmit } = useForm<JobFormValues>({
    resolver: zodResolver(jobSchema),
    defaultValues,
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            label="Title"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            placeholder="e.g. Backend Engineer (Node)"
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            label="Description"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            placeholder="What the role involves."
            multiline
          />
        )}
      />
      <Controller
        control={control}
        name="skillsText"
        render={({ field, fieldState }) => (
          <TextField
            label="Required skills"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            hint="Comma-separated, e.g. node, postgresql, typescript"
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
        name="workType"
        render={({ field, fieldState }) => (
          <SegmentedControl
            label="Work type"
            options={WORK_OPTIONS}
            value={field.value === '' ? null : field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="employmentType"
        render={({ field, fieldState }) => (
          <SegmentedControl
            label="Employment type"
            options={EMPLOYMENT_OPTIONS}
            value={field.value === '' ? null : field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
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
                placeholder="70000"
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
                placeholder="100000"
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
        name="status"
        render={({ field, fieldState }) => (
          <SegmentedControl
            label="Status"
            options={STATUS_OPTIONS}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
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

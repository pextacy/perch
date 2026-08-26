import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { SegmentedControl } from '../../components/SegmentedControl';
import { TextField } from '../../components/TextField';
import { useDeckFilters } from '../../hooks/useDeckFilters';
import { SENIORITY_OPTIONS as SENIORITY_BASE, WORK_OPTIONS as WORK_BASE } from '../../lib/options';
import { tokens } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import type { Seniority, WorkType } from '../../types/domain';

type WorkChoice = WorkType | 'any';
type SeniorityChoice = Seniority | 'any';

// Filters add an "Any" choice on top of the shared label maps (src/lib/options).
const WORK_OPTIONS: { label: string; value: WorkChoice }[] = [
  { label: 'Any', value: 'any' },
  ...WORK_BASE,
];
const SENIORITY_OPTIONS: { label: string; value: SeniorityChoice }[] = [
  { label: 'Any', value: 'any' },
  ...SENIORITY_BASE,
];

export function FilterSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      {/* Remount on every open/close so local fields re-seed from the committed
          filters — a cancelled edit (backdrop tap) must not linger on the next open. */}
      <FilterForm key={visible ? 'open' : 'closed'} onClose={onClose} />
    </Modal>
  );
}

function FilterForm({ onClose }: { onClose: () => void }) {
  const filters = useDeckFilters((s) => s.filters);
  const setFilters = useDeckFilters((s) => s.setFilters);
  const reset = useDeckFilters((s) => s.reset);

  const [workType, setWorkType] = useState<WorkChoice>(filters.workType ?? 'any');
  const [seniority, setSeniority] = useState<SeniorityChoice>(filters.seniority ?? 'any');
  const [minSalary, setMinSalary] = useState(filters.minSalary?.toString() ?? '');
  const [location, setLocation] = useState(filters.location ?? '');

  function apply() {
    // Guard against a non-numeric paste (the number-pad keyboard blocks typing, not
    // pasting): a NaN minSalary would be sent as `gte.NaN` and 400 the whole deck.
    const parsedMin = Number.parseInt(minSalary, 10);
    setFilters({
      workType: workType === 'any' ? null : workType,
      seniority: seniority === 'any' ? null : seniority,
      minSalary: Number.isFinite(parsedMin) ? parsedMin : null,
      location: location.trim() || null,
    });
    onClose();
  }

  function clearAll() {
    reset();
    setWorkType('any');
    setSeniority('any');
    setMinSalary('');
    setLocation('');
    onClose();
  }

  return (
    <View style={styles.sheet}>
      <View style={styles.handle} />
      <Text style={styles.title}>Filters</Text>

      <SegmentedControl<WorkChoice>
        label="Work type"
        options={WORK_OPTIONS}
        value={workType}
        onChange={setWorkType}
      />
      <SegmentedControl<SeniorityChoice>
        label="Seniority"
        options={SENIORITY_OPTIONS}
        value={seniority}
        onChange={setSeniority}
      />
      <TextField
        label="Minimum salary (TRY)"
        value={minSalary}
        onChangeText={setMinSalary}
        keyboardType="number-pad"
        placeholder="e.g. 50000"
      />
      <TextField
        label="Location"
        value={location}
        onChangeText={setLocation}
        placeholder="e.g. İstanbul"
      />

      <View style={styles.actions}>
        <View style={styles.actionItem}>
          <Button title="Reset" variant="secondary" onPress={clearAll} />
        </View>
        <View style={styles.actionItem}>
          <Button title="Apply" onPress={apply} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: tokens.color.shadow },
  sheet: {
    backgroundColor: tokens.color.bg,
    borderTopLeftRadius: tokens.radius.xl,
    borderTopRightRadius: tokens.radius.xl,
    paddingHorizontal: tokens.space.lg,
    paddingTop: tokens.space.sm,
    paddingBottom: tokens.space.xl,
    gap: tokens.space.md,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.border,
    alignSelf: 'center',
    marginBottom: tokens.space.xs,
  },
  title: { ...typography.title, color: tokens.color.textPrimary, marginBottom: tokens.space.xs },
  actions: { flexDirection: 'row', gap: tokens.space.md, marginTop: tokens.space.sm },
  actionItem: { flex: 1 },
});

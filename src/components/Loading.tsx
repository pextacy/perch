import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { tokens } from '../theme/tokens';
import { BrandMark } from './BrandMark';

// Centered loading state for any data screen (CLAUDE §4): the perch mark with a
// spinner beneath, so even the wait carries the brand.
export function Loading() {
  return (
    <View style={styles.container}>
      <BrandMark size={48} />
      <ActivityIndicator color={tokens.color.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space.lg,
  },
});

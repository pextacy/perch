import { StyleSheet, View } from 'react-native';

import { tokens } from '../theme/tokens';

type BrandMarkProps = {
  size?: number;
  tone?: 'brand' | 'mono';
};

// The Perch signature: a small bird settled on a branch — "find your perch."
// Drawn entirely from primitives (no icon/SVG dependency), solid fills only.
// A teal body with an amber beak ties the mark to the brand palette.
export function BrandMark({ size = 56, tone = 'brand' }: BrandMarkProps) {
  const body = tone === 'brand' ? tokens.color.primary : tokens.color.textPrimary;
  const branch = tone === 'brand' ? tokens.color.accent : tokens.color.textFaint;

  const bodyD = Math.round(size * 0.46);
  const branchH = Math.max(3, Math.round(size * 0.085));
  const branchBottom = Math.round(size * 0.18);
  const beak = Math.round(size * 0.12);
  const tail = Math.round(size * 0.34);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Perch"
      style={[styles.box, { width: size, height: size }]}
    >
      {/* tail / wing — a small angled bar tucked behind the body */}
      <View
        style={{
          position: 'absolute',
          width: tail,
          height: Math.max(3, Math.round(size * 0.07)),
          borderRadius: tokens.radius.pill,
          backgroundColor: body,
          left: Math.round(size * 0.12),
          bottom: branchBottom + bodyD * 0.45,
          transform: [{ rotate: '-32deg' }],
        }}
      />
      {/* body */}
      <View
        style={{
          position: 'absolute',
          width: bodyD,
          height: bodyD,
          borderRadius: tokens.radius.pill,
          backgroundColor: body,
          left: Math.round(size * 0.28),
          bottom: branchBottom + branchH - Math.round(size * 0.02),
        }}
      />
      {/* eye */}
      <View
        style={{
          position: 'absolute',
          width: Math.max(3, Math.round(size * 0.07)),
          height: Math.max(3, Math.round(size * 0.07)),
          borderRadius: tokens.radius.pill,
          backgroundColor: tokens.color.bg,
          left: Math.round(size * 0.56),
          bottom: branchBottom + branchH + Math.round(size * 0.2),
        }}
      />
      {/* beak — a small triangle pointing right */}
      <View
        style={{
          position: 'absolute',
          width: 0,
          height: 0,
          borderTopWidth: beak * 0.7,
          borderBottomWidth: beak * 0.7,
          borderLeftWidth: beak,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          borderLeftColor: branch,
          left: Math.round(size * 0.72),
          bottom: branchBottom + branchH + Math.round(size * 0.14),
        }}
      />
      {/* branch */}
      <View
        style={{
          position: 'absolute',
          width: size,
          height: branchH,
          borderRadius: tokens.radius.pill,
          backgroundColor: branch,
          left: 0,
          bottom: branchBottom,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});

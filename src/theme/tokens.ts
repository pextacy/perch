// Design tokens — SOLID COLORS ONLY. No gradients anywhere (CLAUDE.md §0.1, DOCS.md §14).
// This is the single source of color/spacing/radius/type. Components must import from here
// and never inline color literals (enforced by the `perch/no-color-literals` lint rule).
//
// Palette direction — "Field Guide": Perch is a bird settling on the right branch, so the
// surface is warm paper (not clinical white), the brand is a deep teal-pine (the branch),
// and amber marks a priority interest. Semantic green/brick read clearly against the teal.
// Each accent ships as a trio: vivid fill, a pale `Soft` tint, and a dark `Ink` for text.
export const tokens = {
  color: {
    bg: '#FBFAF7', // warm paper, not clinical white
    surface: '#F4F1EB',
    surfaceAlt: '#EAE6DC',
    border: '#E3DED3',
    textPrimary: '#181B19',
    textSecondary: '#5C625E',
    textFaint: '#9B9D95',
    primary: '#0F6E78', // brand — deep teal-pine (the branch), solid
    primaryDark: '#0A535B', // pressed / depth
    primarySoft: '#E1ECED', // quiet brand fill (selected rows, tinted badges)
    onPrimary: '#FFFFFF',
    success: '#1E9E63', // interested
    successSoft: '#E3F1E9',
    successInk: '#0E6B41',
    danger: '#C8463F', // pass
    dangerSoft: '#F7E5E3',
    dangerInk: '#9A302B',
    accent: '#E0A11E', // priority interest
    accentSoft: '#F8EDD4',
    accentInk: '#8A5B05',
    shadow: 'rgba(20,28,24,0.10)', // single flat shadow color, NOT a gradient
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 8, md: 14, lg: 22, xl: 28, pill: 999 },
  type: {
    hero: { fontSize: 32, fontWeight: '800', lineHeight: 37, letterSpacing: -0.6 },
    display: { fontSize: 25, fontWeight: '800', lineHeight: 30, letterSpacing: -0.4 },
    title: { fontSize: 19, fontWeight: '700', lineHeight: 25, letterSpacing: -0.2 },
    body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
    label: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
    eyebrow: {
      fontSize: 11,
      fontWeight: '700',
      lineHeight: 14,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
    },
  },
} as const;

export type Tokens = typeof tokens;
export type ColorToken = keyof typeof tokens.color;

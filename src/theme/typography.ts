import type { TextStyle } from 'react-native';

import { tokens } from './tokens';

// Typed text styles derived from the token scale (DOCS.md §14). Use these instead of
// re-declaring fontSize/weight/lineHeight in component stylesheets.
export const typography = tokens.type as Record<keyof typeof tokens.type, TextStyle>;

export type TypographyVariant = keyof typeof typography;

import { tokens } from '../tokens';

// Smoke test + a real guard for golden rule §0.1: no token value is ever a gradient.
describe('design tokens', () => {
  it('exposes the documented color, space, radius and type scales', () => {
    expect(tokens.color.primary).toBe('#0F6E78');
    expect(Object.keys(tokens.space)).toEqual(['xs', 'sm', 'md', 'lg', 'xl', 'xxl']);
    expect(tokens.radius.pill).toBe(999);
    expect(tokens.type.title.fontWeight).toBe('700');
  });

  it('contains no gradient values anywhere in the palette', () => {
    for (const value of Object.values(tokens.color)) {
      expect(value.toLowerCase()).not.toContain('gradient');
    }
  });
});

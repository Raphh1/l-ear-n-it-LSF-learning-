import { describe, it, expect } from 'vitest';
import { themes, themeLabel } from '@/lib/themes';

describe('themes', () => {
  it('has 16 themes', () => {
    expect(themes.length).toBe(16);
  });

  it('resolves a slug to its label', () => {
    expect(themeLabel('nature')).toBe('Nature et animaux');
  });

  it('falls back to Divers for an unknown slug', () => {
    expect(themeLabel('x')).toBe('Divers');
  });
});

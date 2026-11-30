import { describe, it, expect } from 'vitest';
import { contrastRatio } from '@/lib/contrast';
import { PALETTE, TEXT_ON, surfaceClass, type ArcadeColor } from '@/components/arcade/palette';

const colors = Object.keys(PALETTE) as ArcadeColor[];

describe('contrastRatio', () => {
  it('computes WCAG ratios', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(contrastRatio('#121212', '#FFFFFF')).toBeCloseTo(18.73, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
  });
});

describe('palette', () => {
  it.each(colors)('text on %s meets AA', color => {
    const text = TEXT_ON[color] === 'white' ? '#FFFFFF' : PALETTE.night;
    expect(contrastRatio(PALETTE[color], text)).toBeGreaterThanOrEqual(4.5);
  });

  it('surface classes pair each background with its readable text', () => {
    for (const color of colors) {
      expect(surfaceClass[color]).toBe(`bg-${color} text-${TEXT_ON[color]}`);
    }
  });
});

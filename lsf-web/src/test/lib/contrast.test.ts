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

describe('pairs added by the redesign', () => {
  it('yellow text on night is readable (menu option and memory card)', () => {
    expect(contrastRatio(PALETTE.yellow, PALETTE.night)).toBeGreaterThanOrEqual(4.5);
  });

  // WCAG 1.4.11 : 3:1 pour les éléments graphiques porteurs d'information
  it.each([
    ['green gauge on night', PALETTE.green, PALETTE.night],
    ['magenta hearts on white', PALETTE.magenta, '#FFFFFF'],
    ['night segments on white', PALETTE.night, '#FFFFFF'],
    ['night segments on chalk', PALETTE.night, PALETTE.chalk],
  ])('%s reaches 3:1', (_, fill, background) => {
    expect(contrastRatio(fill, background)).toBeGreaterThanOrEqual(3);
  });
});

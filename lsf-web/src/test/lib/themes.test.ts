import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

  it('matches the themes of curriculum.json, in order', () => {
    const file = resolve(process.cwd(), '../lsf-api/Data/curriculum.json');
    const curriculum = JSON.parse(readFileSync(file, 'utf8')) as { themes: { slug: string; label: string }[] };
    expect(themes.map(t => ({ slug: t.slug, label: t.label }))).toEqual(curriculum.themes);
  });
});

import { describe, it, expect } from 'vitest';
import { summarizeModules } from '@/lib/moduleSummary';
import type { Module } from '@/lib/types';

const mod = (id: number, progress: Module['progress']): Module => ({
  id, title: `M${id}`, description: null, level: 1, sortOrder: id, lessonCount: 3, hasPhraseLessons: false, hasSignLessons: true, theme: 'bases', progress,
});

describe('summarizeModules', () => {
  it('adds up stars, started modules and beaten bosses', () => {
    expect(summarizeModules([
      mod(1, { starsEarned: 9, starsMax: 9, bossUnlocked: true, bossWon: true }),
      mod(2, { starsEarned: 2, starsMax: 9, bossUnlocked: false, bossWon: false }),
      mod(3, { starsEarned: 0, starsMax: 6, bossUnlocked: false, bossWon: false }),
    ])).toEqual({ starsEarned: 11, starsMax: 24, started: 2, bossesWon: 1, total: 3 });
  });

  it('returns null for visitors, whose modules carry no progress', () => {
    expect(summarizeModules([mod(1, null), mod(2, undefined)])).toBeNull();
  });
});

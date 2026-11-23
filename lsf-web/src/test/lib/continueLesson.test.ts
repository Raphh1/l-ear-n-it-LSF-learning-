import { describe, it, expect } from 'vitest';
import { pickModuleToContinue, pickLessonToContinue } from '@/lib/continueLesson';
import type { Module, ModuleDetail, LessonSummary, ModuleProgress, LessonProgress } from '@/lib/types';

const mod = (id: number, lessonCount: number, progress?: Partial<ModuleProgress> | null): Module => ({
  id, title: `M${id}`, description: null, level: 1, sortOrder: id, lessonCount, hasPhraseLessons: false, hasSignLessons: true, theme: 'bases',
  progress: progress === null ? null : progress ? { starsEarned: 0, starsMax: 3 * lessonCount, bossUnlocked: false, bossWon: false, ...progress } : undefined,
});

const lesson = (n: number, progress: LessonProgress | null): LessonSummary => ({
  id: `l${n}`, title: `L${n}`, description: null, sortOrder: n, xpReward: 10, signCount: 5, lessonType: 'signs', phraseCount: 0, progress,
});

const detail = (lessons: LessonSummary[]): ModuleDetail => ({ ...mod(1, lessons.length), lessons });

describe('pickModuleToContinue', () => {
  it('returns null without modules', () => {
    expect(pickModuleToContinue([])).toBeNull();
  });

  it('skips modules without lessons', () => {
    expect(pickModuleToContinue([mod(1, 0), mod(2, 3)])?.id).toBe(2);
  });

  it('skips finished modules', () => {
    expect(pickModuleToContinue([mod(1, 3, { bossUnlocked: true }), mod(2, 3, { starsEarned: 2 })])?.id).toBe(2);
  });

  it('falls back to the first module when everything is finished', () => {
    expect(pickModuleToContinue([mod(1, 3, { bossUnlocked: true }), mod(2, 3, { bossUnlocked: true })])?.id).toBe(1);
  });

  it('takes the first module when progress is missing', () => {
    expect(pickModuleToContinue([mod(1, 3, null), mod(2, 3, null)])?.id).toBe(1);
  });
});

describe('pickLessonToContinue', () => {
  it('takes the first open lesson without stars', () => {
    const result = pickLessonToContinue(detail([
      lesson(1, { stars: 2, isUnlocked: true }),
      lesson(2, { stars: 0, isUnlocked: true }),
      lesson(3, { stars: 0, isUnlocked: false }),
    ]));
    expect(result).toEqual({ lesson: expect.objectContaining({ id: 'l2' }), number: 2 });
  });

  it('falls back to the first lesson when all have stars', () => {
    const result = pickLessonToContinue(detail([lesson(1, { stars: 3, isUnlocked: true }), lesson(2, { stars: 3, isUnlocked: true })]));
    expect(result).toEqual({ lesson: expect.objectContaining({ id: 'l1' }), number: 1 });
  });

  it('treats missing progress as open and without stars', () => {
    expect(pickLessonToContinue(detail([lesson(1, null), lesson(2, null)]))?.number).toBe(1);
  });

  it('returns null without lessons', () => {
    expect(pickLessonToContinue(detail([]))).toBeNull();
  });
});

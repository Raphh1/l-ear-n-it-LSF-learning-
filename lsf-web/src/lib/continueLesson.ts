import type { Module, ModuleDetail, LessonSummary } from '@/lib/types';

// Un module est fini quand son boss est ouvert : toutes ses leçons ont au moins 1 étoile
export function pickModuleToContinue(modules: Module[]): Module | null {
  const withLessons = modules.filter(m => m.lessonCount > 0);
  return withLessons.find(m => m.progress?.bossUnlocked !== true) ?? withLessons[0] ?? null;
}

export function pickLessonToContinue(module: ModuleDetail): { lesson: LessonSummary; number: number } | null {
  const lessons = module.lessons;
  if (lessons.length === 0) return null;

  const index = lessons.findIndex(l => (l.progress?.isUnlocked ?? true) && (l.progress?.stars ?? 0) === 0);
  const chosen = index === -1 ? 0 : index;
  return { lesson: lessons[chosen], number: chosen + 1 };
}

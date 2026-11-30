import type { Module } from '@/lib/types';

export interface ModuleProgress {
  module: Module;
  completedLessons: number;
  totalLessons: number;
  percent: number;
}

// Une leçon jouée sans être terminée laisse des étoiles (GameScores) : le module est quand même commencé.
export function isModuleStarted(item: ModuleProgress): boolean {
  return item.completedLessons > 0 || (item.module.progress?.starsEarned ?? 0) > 0;
}

export function getLevelFromXp(xp: number) {
  const level = Math.floor(xp / 100) + 1;
  const xpInLevel = xp % 100;
  const xpForNext = 100;
  return { level, xpInLevel, xpForNext };
}

export const levelLabels: Record<number, string> = {
  1: 'Débutant',
  2: 'Intermédiaire',
  3: 'Avancé',
};

export const levelColors: Record<number, string> = {
  1: 'from-emerald-500 to-teal-500',
  2: 'from-violet-500 to-indigo-600',
  3: 'from-rose-500 to-orange-400',
};

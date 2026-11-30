import type { Module } from '@/lib/types';

export interface ModuleSummary {
  starsEarned: number;
  starsMax: number;
  started: number;
  bossesWon: number;
  total: number;
}

export function summarizeModules(modules: Module[]): ModuleSummary | null {
  const withProgress = modules.filter(m => m.progress);
  if (withProgress.length === 0) return null;

  return withProgress.reduce<ModuleSummary>(
    (acc, m) => ({
      starsEarned: acc.starsEarned + m.progress!.starsEarned,
      starsMax: acc.starsMax + m.progress!.starsMax,
      started: acc.started + (m.progress!.starsEarned > 0 ? 1 : 0),
      bossesWon: acc.bossesWon + (m.progress!.bossWon ? 1 : 0),
      total: acc.total,
    }),
    { starsEarned: 0, starsMax: 0, started: 0, bossesWon: 0, total: modules.length },
  );
}

export type Multiplier = 1 | 2 | 3;

// ×2 après 3 bonnes réponses d'affilée, ×3 après 6
export function comboMultiplier(streak: number): Multiplier {
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

export function nextStreak(streak: number, isCorrect: boolean): number {
  return isCorrect ? streak + 1 : 0;
}

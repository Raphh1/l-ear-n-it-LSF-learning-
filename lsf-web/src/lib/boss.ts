export type BossOutcome = 'playing' | 'won' | 'lost';

// La défaite passe avant la victoire : une 3e erreur sur la dernière question fait perdre
export function bossOutcome(correct: number, wrong: number, total: number, maxErrors = 3): BossOutcome {
  if (wrong >= maxErrors) return 'lost';
  if (correct + wrong >= total) return 'won';
  return 'playing';
}

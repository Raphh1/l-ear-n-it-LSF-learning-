// Mêmes seuils que l'API (StarRules) : 1 étoile à 50 %, 2 à 80 %, 3 à 100 %
export function starsForPercent(percent: number): 0 | 1 | 2 | 3 {
  if (percent >= 100) return 3;
  if (percent >= 80) return 2;
  if (percent >= 50) return 1;
  return 0;
}

export function accuracyPercent(correct: number, total: number): number {
  return total > 0 ? Math.floor((correct * 100) / total) : 0;
}

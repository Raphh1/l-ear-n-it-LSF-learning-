export function resultTitle(percent: number): string {
  if (percent === 100) return 'Parfait !';
  if (percent >= 75) return 'Très bien !';
  if (percent >= 50) return 'Pas mal !';
  return "Continue à t'entraîner !";
}

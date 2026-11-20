import type { CompleteLessonResponse } from '@/lib/api/progress';

export function resultTitle(percent: number): string {
  if (percent === 100) return 'Parfait !';
  if (percent >= 75) return 'Très bien !';
  if (percent >= 50) return 'Pas mal !';
  return "Continue à t'entraîner !";
}

// L'API ne crédite les XP d'une leçon qu'à la première partie terminée,
// mais renvoie quand même un xpEarned calculé : on ne l'affiche que s'il est gagné
export function completionXp(completion: CompleteLessonResponse | null): number {
  return completion?.isFirstCompletion ? completion.xpEarned : 0;
}

export function completionNote(completion: CompleteLessonResponse | null): string | null {
  if (!completion) return null;
  return completion.isFirstCompletion
    ? 'Première partie terminée sur cette leçon : XP enregistrés !'
    : 'Tu as déjà gagné les XP de cette leçon : rejoue pour améliorer tes étoiles.';
}

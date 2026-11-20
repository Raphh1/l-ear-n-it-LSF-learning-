import { describe, it, expect } from 'vitest';
import { completionNote, completionXp, resultTitle } from '@/lib/gameFeedback';

const completion = (isFirstCompletion: boolean) => ({ xpEarned: 8, isFirstCompletion, newXpTotal: 13, newStreakDays: 1 });

describe('completionXp', () => {
  it('counts XP only on the first completion of a lesson', () => {
    expect(completionXp(completion(true))).toBe(8);
    expect(completionXp(completion(false))).toBe(0);
  });

  it('shows nothing until the API has answered', () => {
    expect(completionXp(null)).toBe(0);
  });
});

describe('completionNote', () => {
  it('explains where the XP went', () => {
    expect(completionNote(completion(true))).toBe('Première partie terminée sur cette leçon : XP enregistrés !');
    expect(completionNote(completion(false))).toBe("Tu as déjà gagné les XP de cette leçon : rejoue pour améliorer tes étoiles.");
    expect(completionNote(null)).toBeNull();
  });
});

describe('resultTitle', () => {
  it('cheers according to the score', () => {
    expect(resultTitle(100)).toBe('Parfait !');
    expect(resultTitle(80)).toBe('Très bien !');
    expect(resultTitle(50)).toBe('Pas mal !');
    expect(resultTitle(18)).toBe("Continue à t'entraîner !");
  });
});

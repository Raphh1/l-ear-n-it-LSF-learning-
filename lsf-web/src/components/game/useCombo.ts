'use client';

import { useCallback, useRef, useState } from 'react';
import { comboMultiplier, nextStreak, type Multiplier } from '@/lib/combo';

export function useCombo() {
  // La ref donne la série à jour dans le même tour que la réponse, sans attendre le rendu
  const streakRef = useRef(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState<Multiplier>(1);

  // Renvoie le multiplicateur qui s'applique à la réponse qu'on vient de donner
  const register = useCallback((isCorrect: boolean): Multiplier => {
    const next = nextStreak(streakRef.current, isCorrect);
    streakRef.current = next;
    setStreak(next);
    const multiplier = comboMultiplier(next);
    setBest(b => (multiplier > b ? multiplier : b));
    return multiplier;
  }, []);

  const reset = useCallback(() => {
    streakRef.current = 0;
    setStreak(0);
    setBest(1);
  }, []);

  return { streak, multiplier: comboMultiplier(streak), best, register, reset };
}

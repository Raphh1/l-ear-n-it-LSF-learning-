import { api } from '@/lib/api';
import type { SignInLesson } from '@/lib/types';
import type { AnswerCounts } from './scores';

export interface Boss {
  moduleId: number;
  moduleTitle: string;
  isUnlocked: boolean;
  alreadyWon: boolean;
  signs: SignInLesson[];
}

export interface BossResult {
  won: boolean;
  firstVictory: boolean;
  xpEarned: number;
  newXpTotal: number | null;
}

export const bossApi = {
  get: (moduleId: number) => api.get<Boss>(`/api/modules/${moduleId}/boss`),
  complete: (moduleId: number, counts: AnswerCounts) =>
    api.post<BossResult>(`/api/modules/${moduleId}/boss/complete`, counts),
};

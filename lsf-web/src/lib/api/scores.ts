import { api } from '@/lib/api';

export interface LeaderboardEntry {
  username: string;
  score: number;
  playedAt: string;
}

export interface GlobalLeaderboardEntry {
  username: string;
  totalScore: number;
  rank: number;
}

export interface GameRecord {
  gameType: string;
  best: number;
}

export interface AnswerCounts {
  correctCount: number;
  wrongCount: number;
}

export function countAnswers(attempts: { isCorrect: boolean }[]): AnswerCounts {
  const correctCount = attempts.filter(a => a.isCorrect).length;
  return { correctCount, wrongCount: attempts.length - correctCount };
}

export const scoresApi = {
  submit: (gameType: string, lessonId: string, score: number, counts?: AnswerCounts) =>
    api.post('/api/scores', { gameType, lessonId, score, ...counts }),

  getLeaderboard: (game: string, lessonId: string) =>
    api.get<LeaderboardEntry[]>(`/api/scores/leaderboard?game=${game}&lessonId=${lessonId}`),

  getMyBest: (game: string, lessonId: string) =>
    api.get<{ best: number | null }>(`/api/scores/me/best?game=${game}&lessonId=${lessonId}`),

  getGlobalLeaderboard: () =>
    api.get<GlobalLeaderboardEntry[]>('/api/scores/leaderboard/global'),

  getMyRecords: (lessonId?: string) =>
    api.get<GameRecord[]>(`/api/scores/me/records${lessonId ? `?lessonId=${lessonId}` : ''}`),
};

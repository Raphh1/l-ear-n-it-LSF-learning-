import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({ api: { post: vi.fn(), get: vi.fn() } }));

import { api } from '@/lib/api';
import { scoresApi, countAnswers } from '@/lib/api/scores';

describe('scoresApi.submit', () => {
  beforeEach(() => vi.mocked(api.post).mockReset());

  it('sends correct and wrong counts when given', () => {
    scoresApi.submit('quiz', 'l1', 80, { correctCount: 4, wrongCount: 1 });

    expect(api.post).toHaveBeenCalledWith('/api/scores', {
      gameType: 'quiz', lessonId: 'l1', score: 80, correctCount: 4, wrongCount: 1,
    });
  });

  it('sends only the score without counts', () => {
    scoresApi.submit('vitesse', 'l1', 22);

    expect(api.post).toHaveBeenCalledWith('/api/scores', { gameType: 'vitesse', lessonId: 'l1', score: 22 });
  });
});

describe('countAnswers', () => {
  it('counts right and wrong attempts', () => {
    expect(countAnswers([{ isCorrect: true }, { isCorrect: false }, { isCorrect: true }])).toEqual({ correctCount: 2, wrongCount: 1 });
  });

  it('handles no attempt', () => {
    expect(countAnswers([])).toEqual({ correctCount: 0, wrongCount: 0 });
  });
});

describe('scoresApi.getMyRecords', () => {
  beforeEach(() => vi.mocked(api.get).mockReset());

  it('asks for all records', () => {
    scoresApi.getMyRecords();
    expect(api.get).toHaveBeenCalledWith('/api/scores/me/records');
  });

  it('filters by lesson', () => {
    scoresApi.getMyRecords('l1');
    expect(api.get).toHaveBeenCalledWith('/api/scores/me/records?lessonId=l1');
  });
});

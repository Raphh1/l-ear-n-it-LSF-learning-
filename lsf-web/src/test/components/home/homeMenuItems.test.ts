import { describe, it, expect } from 'vitest';
import { buildHomeMenuItems, type HomeMenuData } from '@/components/home/homeMenuItems';

const base: HomeMenuData = {
  username: 'lea',
  continueTo: { moduleTitle: 'Alphabet', lessonTitle: 'Lettres A à F', lessonId: 'l3', number: 3, moduleStars: '4 / 15' },
  signCount: 120,
  moduleCount: 6,
  daily: { alreadyPlayed: false, wasCorrect: null },
  leaderboard: [
    { username: 'max', totalScore: 900, rank: 1 },
    { username: 'lea', totalScore: 500, rank: 14 },
  ],
  dueCount: 7,
  quests: { done: 1, total: 3 },
};

const byId = (data: HomeMenuData, id: string) => buildHomeMenuItems(data).find(i => i.id === id)!;

describe('buildHomeMenuItems', () => {
  it('shows Commencer instead of Continuer to visitors', () => {
    const items = buildHomeMenuItems({ ...base, username: null, continueTo: null });
    expect(items.map(i => i.id)).toEqual(['commencer', 'jouer', 'defi', 'classement']);
    expect(items[0].href).toBe('/register');
    expect(items[0].preview.action).toBe("S'inscrire");
  });

  it('continues the next lesson of a logged-in user', () => {
    const items = buildHomeMenuItems(base);
    expect(items.map(i => i.id)).toEqual(['continuer', 'jouer', 'defi', 'classement']);
    expect(items[0].subtitle).toBe('Alphabet · leçon 3');
    expect(items[0].href).toBe('/lessons/l3');
    expect(items[0].preview.title).toBe('Lettres A à F');
  });

  it('sends to the modules list when there is nothing to continue', () => {
    expect(byId({ ...base, continueTo: null }, 'continuer').href).toBe('/modules');
  });

  it('gives the user rank in the leaderboard subtitle', () => {
    expect(byId(base, 'classement').subtitle).toBe('Tu es 14e');
    expect(byId({ ...base, username: 'max' }, 'classement').subtitle).toBe('Tu es en tête');
    expect(byId({ ...base, username: 'zoe' }, 'classement').subtitle).toBe('Les meilleurs joueurs');
  });

  it('tells whether the daily challenge was won', () => {
    expect(byId(base, 'defi').preview.title).toBe('À jouer');
    expect(byId({ ...base, daily: { alreadyPlayed: true, wasCorrect: true } }, 'defi').preview.title).toBe('Réussi');
    expect(byId({ ...base, daily: { alreadyPlayed: true, wasCorrect: false } }, 'defi').preview.title).toBe('Raté');
  });

  it('fills the play preview with the modes and the review pile', () => {
    const jouer = byId(base, 'jouer').preview;
    expect(jouer.chips).toHaveLength(9);
    expect(jouer.stats).toContainEqual({ label: 'Signes à réviser', value: '7' });
    expect(byId({ ...base, username: null, dueCount: null }, 'jouer').preview.stats.map(s => s.label)).toEqual(['Modes de jeu']);
  });

  it('shows the daily quests next to the challenge', () => {
    expect(byId(base, 'defi').preview.stats).toContainEqual({ label: 'Quêtes du jour', value: '1 / 3' });
    expect(byId({ ...base, quests: null }, 'defi').preview.stats.map(s => s.label)).toEqual(['Signe du jour']);
  });
});

import { describe, it, expect } from 'vitest';
import { buildTickerItems, showTicker, type TickerData } from '@/lib/ticker';

const empty: TickerData = {
  username: null, signCount: null, daily: null, leaderboard: [], quests: null, dueCount: null, badges: null,
};

const player: TickerData = {
  username: 'kolayr',
  signCount: 4245,
  daily: { alreadyPlayed: false, wasCorrect: null },
  leaderboard: [
    { username: 'lina', totalScore: 312, rank: 1 },
    { username: 'kolayr', totalScore: 300, rank: 2 },
  ],
  quests: [
    { questType: 'lessons', label: 'Termine 2 leçons', targetValue: 2, currentValue: 1, isCompleted: false, xpReward: 20 },
    { questType: 'quiz', label: 'Joue un quiz', targetValue: 1, currentValue: 1, isCompleted: true, xpReward: 10 },
  ],
  dueCount: 7,
  badges: [
    { id: 1, slug: 'a', title: 'Premier pas', description: 'Termine une leçon', icon: '', earned: true, earnedAt: '2026-11-01' },
    { id: 2, slug: 'b', title: 'Assidu', description: '5 jours de série', icon: '', earned: false, earnedAt: null },
  ],
};

describe('buildTickerItems', () => {
  it('tells a player where they stand, with real data only', () => {
    expect(buildTickerItems(player)).toEqual([
      "Défi du jour : un nouveau signe t'attend",
      'Tu es 2e au classement',
      'En tête : lina avec 312 points',
      'Quêtes du jour : 1 sur 2 terminée',
      'Quête en cours : Termine 2 leçons (1 / 2)',
      '7 signes à réviser',
      'Prochain badge : Assidu, 5 jours de série',
      `${(4245).toLocaleString('fr-FR')} signes dans le dictionnaire`,
    ]);
  });

  it('never reveals the daily sign', () => {
    const items = buildTickerItems({ ...player, daily: { alreadyPlayed: true, wasCorrect: true } });
    expect(items[0]).toBe('Défi du jour réussi, reviens demain');
    expect(buildTickerItems({ ...player, daily: { alreadyPlayed: true, wasCorrect: false } })[0])
      .toBe('Défi du jour raté, retente ta chance demain');
  });

  it('celebrates the leader and an empty review pile', () => {
    const items = buildTickerItems({
      ...player,
      leaderboard: [{ username: 'kolayr', totalScore: 300, rank: 1 }],
      dueCount: 0,
      quests: [],
      badges: [],
    });
    expect(items).toContain('Tu es en tête du classement');
    expect(items).not.toContain('En tête : kolayr avec 300 points');
    expect(items).toContain('Aucun signe à réviser');
    expect(items.some(i => i.startsWith('Quête'))).toBe(false);
    expect(items.some(i => i.startsWith('Prochain badge'))).toBe(false);
  });

  it('invites visitors to sign up', () => {
    expect(buildTickerItems({ ...empty, signCount: 1, daily: { alreadyPlayed: false, wasCorrect: null } })).toEqual([
      "Défi du jour : un nouveau signe t'attend",
      '1 signe dans le dictionnaire',
      'Crée ton compte pour suivre ta progression',
    ]);
  });

  it('pluralises single items', () => {
    const items = buildTickerItems({ ...player, dueCount: 1 });
    expect(items).toContain('1 signe à réviser');
  });
});

describe('showTicker', () => {
  it.each([
    ['/', true],
    ['/jeux', true],
    ['/jeux/quiz', true],
    ['/jeux/classement', true],
    ['/modules/3', true],
    ['/jeux/quiz/abc', false],
    ['/jeux/boss/12', false],
    ['/jeux/defi', false],
    ['/jeux/srs', false],
    ['/login', false],
    ['/register', false],
  ])('%s → %s', (path, expected) => {
    expect(showTicker(path)).toBe(expected);
  });
});

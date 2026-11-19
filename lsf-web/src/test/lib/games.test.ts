import { describe, it, expect } from 'vitest';
import { GAME_MODES, findMode, formatRecord, modeHref, modesForLesson } from '@/lib/games';

// toLocaleString('fr-FR') sépare les milliers par une espace insécable fine
const plain = (s: string | null) => s?.replace(/\s/g, ' ');

describe('GAME_MODES', () => {
  it('lists the 9 modes in order', () => {
    expect(GAME_MODES.map(m => m.slug)).toEqual(['defi', 'srs', 'quiz', 'vitesse', 'inverse', 'memoire', 'survie', 'revision', 'constructeur']);
  });

  it('only adds soft hyphens to the Constructeur title', () => {
    const softHyphen = String.fromCharCode(0xad);
    expect(findMode('constructeur')!.title.split(softHyphen).join('')).toBe('Constructeur');
    expect(findMode('constructeur')!.title.split(softHyphen)).toHaveLength(3);
  });

  it('finds a mode by slug', () => {
    expect(findMode('survie')?.difficulty).toBe(3);
    expect(findMode('nimporte')).toBeUndefined();
  });
});

describe('modeHref', () => {
  it('goes to the lesson for lesson games', () => {
    expect(modeHref(findMode('quiz')!, 'l1')).toBe('/jeux/quiz/l1');
  });

  it('goes to the game page without a lesson', () => {
    expect(modeHref(findMode('quiz')!)).toBe('/jeux/quiz');
    expect(modeHref(findMode('defi')!, 'l1')).toBe('/jeux/defi');
  });
});

describe('formatRecord', () => {
  it('adds the unit of the game', () => {
    expect(formatRecord(findMode('quiz')!, 91)).toBe('91 %');
    expect(plain(formatRecord(findMode('vitesse')!, 1240))).toBe('1 240 points');
  });

  it('says when the game was never played', () => {
    expect(formatRecord(findMode('quiz')!, null)).toBe('Pas encore joué');
    expect(formatRecord(findMode('quiz')!, undefined)).toBe('Pas encore joué');
  });

  it('has no record for games without one', () => {
    expect(formatRecord(findMode('defi')!, 5)).toBeNull();
  });
});

describe('modesForLesson', () => {
  it('gives the sign games', () => {
    expect(modesForLesson('signs').map(m => m.slug)).toEqual(['quiz', 'vitesse', 'inverse', 'memoire', 'survie', 'revision']);
  });

  it('gives the phrase game', () => {
    expect(modesForLesson('phrases').map(m => m.slug)).toEqual(['constructeur']);
  });
});

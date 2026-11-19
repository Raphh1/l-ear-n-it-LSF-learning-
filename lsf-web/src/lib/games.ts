import type { ArcadeColor } from '@/components/arcade/palette';

export interface GameMode {
  slug: string;
  title: string;
  tagline: string;
  color: ArcadeColor;
  difficulty: 1 | 2 | 3;
  // null : le jeu ne se joue pas sur une leçon
  lessonType: 'signs' | 'phrases' | null;
  // null : pas de record (pas de score enregistré pour ce jeu)
  recordUnit: string | null;
}

// Trait d'union conditionnel : césure possible de « Constructeur » sur les cartes étroites, invisible ailleurs
const SHY = String.fromCharCode(0xad);

export const GAME_MODES: GameMode[] = [
  { slug: 'defi', title: 'Défi du jour', tagline: '1 signe par jour', color: 'yellow', difficulty: 2, lessonType: null, recordUnit: null },
  { slug: 'srs', title: 'Révision SRS', tagline: 'Tes signes à revoir', color: 'green', difficulty: 2, lessonType: null, recordUnit: null },
  { slug: 'quiz', title: 'Quiz', tagline: 'Trouve le bon mot', color: 'orange', difficulty: 1, lessonType: 'signs', recordUnit: '%' },
  { slug: 'vitesse', title: 'Vitesse', tagline: 'Réponds le plus vite possible', color: 'blue', difficulty: 2, lessonType: 'signs', recordUnit: 'points' },
  { slug: 'inverse', title: 'Mode inversé', tagline: 'Retrouve le bon signe', color: 'magenta', difficulty: 2, lessonType: 'signs', recordUnit: '%' },
  { slug: 'memoire', title: 'Mémoire', tagline: 'Retrouve les paires', color: 'night', difficulty: 1, lessonType: 'signs', recordUnit: 'paires' },
  { slug: 'survie', title: 'Survie', tagline: 'Tiens contre le chrono', color: 'orange', difficulty: 3, lessonType: 'signs', recordUnit: 'signes' },
  { slug: 'revision', title: 'Révision', tagline: 'Tes erreurs passées', color: 'green', difficulty: 1, lessonType: 'signs', recordUnit: null },
  { slug: 'constructeur', title: `Cons${SHY}truc${SHY}teur`, tagline: 'Assemble une phrase', color: 'blue', difficulty: 3, lessonType: 'phrases', recordUnit: '%' },
];

export function findMode(slug: string): GameMode | undefined {
  return GAME_MODES.find(m => m.slug === slug);
}

export function modesForLesson(lessonType: 'signs' | 'phrases'): GameMode[] {
  return GAME_MODES.filter(m => m.lessonType === lessonType);
}

export function modeHref(mode: GameMode, lessonId?: string): string {
  return mode.lessonType && lessonId ? `/jeux/${mode.slug}/${lessonId}` : `/jeux/${mode.slug}`;
}

export function formatRecord(mode: GameMode, best: number | null | undefined): string | null {
  if (!mode.recordUnit) return null;
  if (best === null || best === undefined) return 'Pas encore joué';
  return `${best.toLocaleString('fr-FR')} ${mode.recordUnit}`;
}

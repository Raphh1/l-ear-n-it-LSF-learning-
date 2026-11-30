export const themes = [
  { slug: 'bases', label: 'Les bases' },
  { slug: 'gens', label: 'Les gens et la famille' },
  { slug: 'emotions', label: 'Émotions et opinions' },
  { slug: 'corps-sante', label: 'Corps et santé' },
  { slug: 'nourriture', label: 'Nourriture et cuisine' },
  { slug: 'maison', label: 'Maison et objets' },
  { slug: 'vetements-achats', label: 'Vêtements et achats' },
  { slug: 'ville-voyage', label: 'Ville, transports et voyages' },
  { slug: 'nature', label: 'Nature et animaux' },
  { slug: 'temps', label: 'Temps et météo' },
  { slug: 'ecole-travail', label: 'École et travail' },
  { slug: 'loisirs', label: 'Loisirs, sports et arts' },
  { slug: 'societe', label: 'Société et institutions' },
  { slug: 'sciences-tech', label: 'Sciences et technologie' },
  { slug: 'communication', label: 'Communication et culture sourde' },
  { slug: 'grammaire', label: 'Mots pour faire des phrases' },
] as const satisfies readonly { slug: string; label: string }[];

export function themeLabel(slug: string): string {
  return themes.find(t => t.slug === slug)?.label ?? 'Divers';
}

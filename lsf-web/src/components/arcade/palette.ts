export type ArcadeColor = 'orange' | 'blue' | 'magenta' | 'green' | 'yellow' | 'night' | 'chalk' | 'white';

export const PALETTE: Record<ArcadeColor, string> = {
  orange: '#FF4A1C',
  blue: '#00A3E0',
  magenta: '#E6007E',
  green: '#00A86B',
  yellow: '#FFCC00',
  night: '#121212',
  chalk: '#F1F1EE',
  white: '#FFFFFF',
};

// Le blanc ne passe pas AA sur orange, bleu et vert : seuls magenta et noir le prennent
export const TEXT_ON: Record<ArcadeColor, 'night' | 'white'> = {
  orange: 'night',
  blue: 'night',
  magenta: 'white',
  green: 'night',
  yellow: 'night',
  night: 'white',
  chalk: 'night',
  white: 'night',
};

// Chaînes littérales pour que Tailwind détecte les classes
export const surfaceClass: Record<ArcadeColor, string> = {
  orange: 'bg-orange text-night',
  blue: 'bg-blue text-night',
  magenta: 'bg-magenta text-white',
  green: 'bg-green text-night',
  yellow: 'bg-yellow text-night',
  night: 'bg-night text-white',
  chalk: 'bg-chalk text-night',
  white: 'bg-white text-night',
};

// Bande coupée en biais à droite (options du menu, lignes de leçon)
export const slantRight = '[clip-path:polygon(0_0,100%_0,calc(100%-18px)_100%,0_100%)]';

// Lien dans un texte : souligné épais, sans couleur propre (le contraste suit le texte)
export const textLink = 'font-bold underline decoration-2 underline-offset-4 hover:decoration-orange';

// clip-path coupe tout ce qui dépasse du bloc : sur un bloc découpé, le contour de focus est tracé à l'intérieur
export const insetFocus = 'focus-visible:outline-3 focus-visible:outline-offset-[-6px] focus-visible:outline-night';

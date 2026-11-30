import { cn } from '@/lib/utils';

// Décor seulement : grand mot évidé derrière le contenu, ignoré des lecteurs d'écran.
// Le parent doit être positionné ; le layout coupe ce qui dépasse à droite.
export function Watermark({ children, className }: { children: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-watermark
      className={cn(
        'pointer-events-none absolute -z-10 select-none whitespace-nowrap font-title font-extrabold uppercase italic leading-none',
        'text-transparent [-webkit-text-stroke:3px_rgb(18_18_18/0.08)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

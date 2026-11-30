'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

// Deux copies de la liste bout à bout : la piste glisse de -50 % et boucle sans à-coup.
// La seconde copie est masquée aux lecteurs d'écran, et retirée si l'utilisateur réduit les animations.
export function NewsTicker({ items }: { items: string[] }) {
  const [paused, setPaused] = useState(false);

  if (items.length === 0) return null;

  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={cn('flex min-w-screen shrink-0 items-center', copy && 'motion-reduce:hidden')}>
      {items.map(item => (
        <li key={item} className="flex items-center gap-4 whitespace-nowrap pr-4">
          <span aria-hidden="true">★</span>
          {item}
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-label="Actualités" className="flex border-b-2 border-night bg-yellow text-night">
      <button
        type="button"
        onClick={() => setPaused(p => !p)}
        aria-pressed={paused}
        aria-label="Mettre le bandeau en pause"
        className="flex shrink-0 items-center bg-night px-3 text-yellow focus-visible:outline-yellow focus-visible:outline-offset-[-4px] motion-reduce:hidden"
      >
        {paused ? <Play className="h-4 w-4 fill-yellow" aria-hidden="true" /> : <Pause className="h-4 w-4 fill-yellow" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1 overflow-hidden motion-reduce:overflow-x-auto">
        <div
          data-testid="ticker-track"
          style={{ animationDuration: `${items.length * 6}s` }}
          className={cn(
            'flex w-max animate-ticker py-1.5 pl-4 font-title text-base font-extrabold uppercase italic hover:[animation-play-state:paused]',
            paused && '[animation-play-state:paused]',
          )}
        >
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { InfoTile } from '@/components/arcade/InfoTile';
import { SignMedia } from '@/components/signs/SignMedia';
import { useDashboardStore } from '@/store/dashboardStore';

export function DailyTile() {
  const daily = useDashboardStore(s => s.daily);
  const [hovered, setHovered] = useState(false);
  // Le signe tourne en boucle, sauf si l'utilisateur réduit les animations : il se lance alors au survol
  const reduced = useReducedMotion();

  const title = !daily?.alreadyPlayed ? "Un signe t'attend" : daily.wasCorrect ? 'Réussi' : 'Raté';

  return (
    <InfoTile
      color="yellow"
      kicker="Défi du jour"
      title={title}
      href="/jeux/defi"
      action={daily?.alreadyPlayed ? 'Voir le défi' : 'Jouer le défi'}
    >
      {daily && (
        <div className="w-36 self-center" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
          <SignMedia sign={daily.sign} isPlaying={!reduced || hovered} decorative />
        </div>
      )}
      <p className="text-sm font-bold">Tout le monde joue le même signe aujourd&apos;hui.</p>
    </InfoTile>
  );
}

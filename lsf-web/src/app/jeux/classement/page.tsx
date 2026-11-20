'use client';

import { useEffect, useState } from 'react';
import { scoresApi, type GlobalLeaderboardEntry } from '@/lib/api/scores';
import { cn } from '@/lib/utils';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { CutBlock } from '@/components/arcade/CutBlock';
import { Skeleton } from '@/components/arcade/Skeleton';
import type { ArcadeColor } from '@/components/arcade/palette';

// Podium : ordre d'affichage 2e, 1er, 3e
const PODIUM: { rank: number; height: string; color: ArcadeColor }[] = [
  { rank: 1, height: 'h-32', color: 'blue' },
  { rank: 0, height: 'h-44', color: 'yellow' },
  { rank: 2, height: 'h-24', color: 'orange' },
];

const RANK_COLORS: ArcadeColor[] = ['yellow', 'blue', 'orange'];
const fr = (n: number) => n.toLocaleString('fr-FR');

export default function ClassementPage() {
  const [entries, setEntries] = useState<GlobalLeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    scoresApi.getGlobalLeaderboard()
      .then(setEntries)
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-2xl flex-col gap-10">
        <ArcadeBackLink href="/jeux">Jeux</ArcadeBackLink>

        <ArcadeHeader watermark="Top" kicker="Les meilleurs joueurs" kickerColor="yellow" title="Classement">
          Somme des meilleurs scores sur tous les jeux et toutes les leçons.
        </ArcadeHeader>

        {!isLoading && entries.length >= 3 && (
          <div className="flex items-end justify-center gap-3" aria-hidden="true">
            {PODIUM.map(({ rank, height, color }) => (
              <div key={rank} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <span className="max-w-full truncate font-title text-lg font-extrabold uppercase italic">{entries[rank].username}</span>
                <span className="text-sm font-bold">{fr(entries[rank].totalScore)} points</span>
                <CutBlock color={color} className={cn('flex w-full items-start justify-center pt-3', height)}>
                  <span className="font-title text-5xl font-extrabold italic">{rank + 1}</span>
                </CutBlock>
              </div>
            ))}
          </div>
        )}

        <ol className="flex flex-col gap-2">
          {isLoading ? (
            [1, 2, 3, 4, 5].map(i => <li key={i}><Skeleton className="h-14" /></li>)
          ) : entries.length === 0 ? (
            <li className="bg-white p-10 text-center font-title text-xl font-extrabold uppercase italic">
              Aucun score pour l&apos;instant. Lance une partie pour ouvrir le classement !
            </li>
          ) : (
            entries.map((entry, i) => (
              <li key={entry.username} className="flex items-center justify-between gap-3 bg-white px-4 py-3">
                <span className="flex min-w-0 items-center gap-3">
                  <CutBlock as="span" color={RANK_COLORS[i] ?? 'night'} cut="sm" className="flex h-9 w-9 shrink-0 items-center justify-center font-title font-extrabold">
                    {i + 1}
                  </CutBlock>
                  <span className="truncate font-bold">{entry.username}</span>
                </span>
                <span className="shrink-0 font-title text-lg font-extrabold italic tabular-nums">{fr(entry.totalScore)} points</span>
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  );
}

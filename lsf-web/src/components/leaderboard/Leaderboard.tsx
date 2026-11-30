'use client';

import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { scoresApi, type LeaderboardEntry } from '@/lib/api/scores';
import { CutBlock } from '@/components/arcade/CutBlock';
import { Skeleton } from '@/components/arcade/Skeleton';
import type { ArcadeColor } from '@/components/arcade/palette';

interface LeaderboardProps {
  game: string;
  lessonId: string;
  /** Libellé d'unité du score (ex: "points", "%", "paires") */
  unit?: string;
}

const RANK_COLORS: ArcadeColor[] = ['yellow', 'blue', 'orange'];

export function Leaderboard({ game, lessonId, unit = 'points' }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    scoresApi.getLeaderboard(game, lessonId)
      .then(setEntries)
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [game, lessonId]);

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-2">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-11" />)}
      </div>
    );
  }

  if (entries.length === 0) {
    return <p className="py-4 text-center font-bold">Sois la première personne à te classer !</p>;
  }

  return (
    <div className="flex w-full flex-col gap-2 text-left">
      <h2 className="mb-1 flex items-center gap-2 font-title text-lg font-extrabold uppercase italic">
        <Trophy className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" /> Classement
      </h2>
      <ol className="flex flex-col gap-1.5">
        {entries.map((entry, i) => (
          <li key={i} className="flex items-center justify-between gap-3 bg-chalk px-3 py-2">
            <span className="flex min-w-0 items-center gap-3">
              <CutBlock as="span" color={RANK_COLORS[i] ?? 'night'} cut="sm" className="flex h-7 w-7 shrink-0 items-center justify-center font-title text-sm font-extrabold">
                {i + 1}
              </CutBlock>
              <span className="truncate font-bold">{entry.username}</span>
            </span>
            <span className="shrink-0 font-title text-lg font-extrabold tabular-nums">{entry.score} {unit}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { scoresApi, type GameRecord } from '@/lib/api/scores';
import { GAME_MODES } from '@/lib/games';
import { useAuthStore } from '@/store/authStore';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { SkewButton } from '@/components/arcade/SkewButton';
import { ModeCardRow } from '@/components/games/ModeCardRow';
import { GamesTiles } from '@/components/games/GamesTiles';

export default function JeuxPage() {
  const user = useAuthStore(s => s.user);
  const [records, setRecords] = useState<GameRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    scoresApi.getMyRecords().then(setRecords).catch(() => {});
  }, [user]);

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <ArcadeHeader watermark="Jouer"
          kicker="Jouer"
          kickerColor="orange"
          title="Choisis ton mode"
          actions={
            <SkewButton href="/jeux/classement">
              <Trophy className="h-5 w-5" aria-hidden="true" /> Classement
            </SkewButton>
          }
        >
          {`${GAME_MODES.length} façons de t'entraîner pour que les signes restent en mémoire.`}
        </ArcadeHeader>

        <ModeCardRow modes={GAME_MODES} records={user ? records : []} showRecords={!!user} />
        <GamesTiles />
      </div>
    </div>
  );
}

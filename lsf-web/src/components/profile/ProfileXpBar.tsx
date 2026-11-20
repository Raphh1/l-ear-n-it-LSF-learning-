'use client';

import { levelLabels } from '@/lib/profile';
import { CutBlock } from '@/components/arcade/CutBlock';
import { GameProgress } from '@/components/game/GameProgress';

interface Props {
  level: number;
  xpTotal: number;
  xpInLevel: number;
  xpForNext: number;
  isLoading: boolean;
}

export function ProfileXpBar({ level, xpTotal, xpInLevel, xpForNext, isLoading }: Props) {
  return (
    <CutBlock color="night" className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <CutBlock as="span" color="yellow" cut="sm" className="w-fit px-2.5 py-0.5 font-title text-sm font-extrabold uppercase italic">
            Niveau {level}
          </CutBlock>
          <span className="font-title text-3xl font-extrabold uppercase italic">
            {isLoading ? '—' : levelLabels[level <= 3 ? level : 3]}
          </span>
        </div>
        <p className="flex items-baseline gap-2 font-title font-extrabold italic">
          <span className="text-4xl">{isLoading ? '—' : `${xpTotal} XP`}</span>
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <GameProgress value={isLoading ? 0 : (xpInLevel / xpForNext) * 100} label="Expérience du niveau" onDark />
        <div className="flex justify-between gap-3 text-sm font-bold">
          <span>{xpInLevel} XP</span>
          <span>{xpForNext} XP pour le niveau {level + 1}</span>
        </div>
      </div>
    </CutBlock>
  );
}

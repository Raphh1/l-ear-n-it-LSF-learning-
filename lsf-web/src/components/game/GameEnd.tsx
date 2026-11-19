'use client';

import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import type { Multiplier } from '@/lib/combo';
import { getLevelFromXp } from '@/lib/profile';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';
import { FallingStars } from './FallingStars';
import { useCountUp } from './useCountUp';

const SEGMENTS = 10;

interface Props {
  title: string;
  score: number;
  // « / 10 », « % », « points »
  scoreSuffix?: string;
  scoreLabel?: string;
  // Absent : le jeu ne donne pas d'étoiles (défi du jour, révision SRS)
  stars?: 0 | 1 | 2 | 3;
  xpEarned?: number;
  // Total après la partie ; inconnu tant que l'API n'a pas répondu
  xpTotalAfter?: number | null;
  bestCombo?: Multiplier;
  onReplay: () => void;
  continueHref: string;
  continueLabel?: string;
  extra?: ReactNode;
}

export function GameEnd({
  title, score, scoreSuffix, scoreLabel, stars, xpEarned = 0, xpTotalAfter, bestCombo = 1,
  onReplay, continueHref, continueLabel = 'Continuer', extra,
}: Props) {
  const shownScore = useCountUp(score);
  const after = typeof xpTotalAfter === 'number' ? getLevelFromXp(xpTotalAfter) : null;
  const leveledUp = after !== null && after.level > getLevelFromXp(Math.max(0, xpTotalAfter! - xpEarned)).level;
  const lit = after ? Math.floor((after.xpInLevel / after.xpForNext) * SEGMENTS) : 0;

  return (
    <div className="flex flex-col items-center gap-6 py-6 text-center">
      <ArcadeTitle as="h1" size="lg">{title}</ArcadeTitle>

      <div className="flex flex-col items-center gap-1">
        <p className="flex items-baseline gap-2 font-title font-extrabold italic leading-none">
          <span className="text-8xl">{shownScore}</span>
          {scoreSuffix && <span className="text-4xl text-night/60">{scoreSuffix}</span>}
        </p>
        {scoreLabel && <p className="font-bold">{scoreLabel}</p>}
      </div>

      {stars !== undefined && <FallingStars count={stars} />}

      {bestCombo > 1 && (
        <CutBlock as="span" color="magenta" cut="sm" className="px-3 py-1 font-title text-lg font-extrabold uppercase italic">
          Meilleur combo ×{bestCombo}
        </CutBlock>
      )}

      {xpEarned > 0 && (
        <div className="flex w-full max-w-xs flex-col items-center gap-2">
          <span className="font-title text-2xl font-extrabold italic">+{xpEarned} XP</span>
          {after && (
            <div
              role="progressbar"
              aria-label="Expérience du niveau"
              aria-valuenow={after.xpInLevel}
              aria-valuemin={0}
              aria-valuemax={after.xpForNext}
              className="flex w-full gap-[3px]"
            >
              {Array.from({ length: SEGMENTS }, (_, i) => (
                <span
                  key={i}
                  style={{ animationDelay: `${0.9 + i * 0.06}s` }}
                  className={`h-2.5 flex-1 -skew-x-[20deg] ${i < lit ? 'answer-fill bg-green' : 'bg-night/15'}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {leveledUp && after && (
        <CutBlock role="status" color="yellow" className="flex flex-col px-8 py-3">
          <span className="font-title text-3xl font-extrabold uppercase italic leading-none">Niveau supérieur</span>
          <span className="font-bold">Niveau {after.level}</span>
        </CutBlock>
      )}

      {extra}

      <div className="flex flex-wrap justify-center gap-4">
        <SkewButton onClick={onReplay} className="bg-chalk text-night">
          <RefreshCw className="h-5 w-5" aria-hidden="true" /> Rejouer
        </SkewButton>
        <SkewButton href={continueHref}>{continueLabel}</SkewButton>
      </div>
    </div>
  );
}

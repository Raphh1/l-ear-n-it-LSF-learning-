import type { ReactNode } from 'react';
import type { Multiplier } from '@/lib/combo';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { CutBlock } from '@/components/arcade/CutBlock';
import type { ArcadeColor } from '@/components/arcade/palette';
import { ComboBadge } from './ComboBadge';

interface Props {
  backHref: string;
  backLabel?: string;
  title: string;
  color?: ArcadeColor;
  // Score, compteur de questions ou chrono
  right?: ReactNode;
  combo?: Multiplier;
}

export function GameHeader({ backHref, backLabel = 'Quitter', title, color = 'orange', right, combo = 1 }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <ArcadeBackLink href={backHref}>{backLabel}</ArcadeBackLink>
      <span className="flex items-center gap-2">
        <CutBlock as="span" color={color} cut="sm" className="px-3 py-0.5 font-title text-lg font-extrabold uppercase italic">{title}</CutBlock>
        <ComboBadge multiplier={combo} />
      </span>
      <div className="flex min-w-16 justify-end font-title text-xl font-extrabold">{right}</div>
    </div>
  );
}

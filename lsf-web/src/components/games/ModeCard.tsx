import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { GameMode } from '@/lib/games';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { TEXT_ON, surfaceClass } from '@/components/arcade/palette';

interface Props {
  mode: GameMode;
  number: number;
  href: string;
  // null : pas de record à afficher (visiteur, ou jeu sans score), on montre l'accroche
  record: string | null;
}

export function ModeCard({ mode, number, href, record }: Props) {
  const onNight = mode.color === 'night';
  const tone = onNight ? 'yellow' : TEXT_ON[mode.color] === 'white' ? 'white' : 'night';

  return (
    <Link
      href={href}
      className={cn(
        'cut relative flex h-full flex-col justify-between overflow-hidden p-4 [--cut:22px] xl:p-3',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-night',
        surfaceClass[mode.color],
        onNight && 'text-yellow',
      )}
    >
      <span aria-hidden="true" className="absolute right-3 top-0 font-title text-6xl font-extrabold italic leading-none opacity-20">
        {String(number).padStart(2, '0')}
      </span>

      <span className="mt-8 font-title text-2xl font-extrabold uppercase italic leading-[0.9] [overflow-wrap:anywhere] xl:text-xl">
        {mode.title}
      </span>

      <span className="flex flex-col gap-1.5">
        {record ? (
          <span className="flex flex-col">
            <span className="text-xs font-bold opacity-85">Record</span>
            <span className="font-title text-xl font-extrabold leading-tight">{record}</span>
          </span>
        ) : (
          <span className="text-xs font-bold">{mode.tagline}</span>
        )}
        <span className="flex flex-col gap-1 text-[11px] font-bold">
          Difficulté
          <SegmentMeter value={mode.difficulty} label="Difficulté" tone={tone} />
        </span>
      </span>
    </Link>
  );
}

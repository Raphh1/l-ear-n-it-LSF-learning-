import { getLevelFromXp } from '@/lib/profile';
import { CutBlock } from './CutBlock';

const SEGMENTS = 10;

interface Props {
  username: string;
  xpTotal: number;
  streakDays: number;
  points?: number;
}

const fr = (n: number) => n.toLocaleString('fr-FR');

export function PlayerBar({ username, xpTotal, streakDays, points }: Props) {
  const { level, xpInLevel, xpForNext } = getLevelFromXp(xpTotal);
  const lit = Math.floor((xpInLevel / xpForNext) * SEGMENTS);

  return (
    <div className="bg-night text-white">
      <div className="mx-auto flex h-10 max-w-6xl items-center gap-3 px-4 md:px-6">
        <CutBlock as="span" color="yellow" cut="sm" className="shrink-0 py-0.5 pl-2.5 pr-3 font-title text-base font-extrabold uppercase">
          Niveau {level}
        </CutBlock>
        <span className="hidden min-w-0 max-w-40 truncate font-title text-base font-bold uppercase sm:block">{username}</span>

        <div
          role="progressbar"
          aria-label="Expérience du niveau"
          aria-valuenow={xpInLevel}
          aria-valuemin={0}
          aria-valuemax={xpForNext}
          className="flex min-w-16 max-w-56 flex-1 gap-[3px]"
        >
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span
              key={i}
              data-testid={i < lit ? 'xp-segment-on' : 'xp-segment-off'}
              className={`h-2 flex-1 -skew-x-[20deg] ${i < lit ? 'bg-green' : 'bg-[#333]'}`}
            />
          ))}
        </div>
        <span className="hidden shrink-0 text-xs text-white/70 sm:inline">{fr(xpInLevel)} / {fr(xpForNext)} XP</span>

        <span className="flex-1" />
        <span className="shrink-0 font-title text-sm font-bold uppercase">
          {`${fr(streakDays)} ${streakDays > 1 ? 'jours' : 'jour'} de série`}
        </span>
        {points !== undefined && (
          <span className="hidden shrink-0 font-title text-sm font-bold uppercase sm:inline">{`${fr(points)} points`}</span>
        )}
      </div>
    </div>
  );
}

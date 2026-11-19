import type { GameRecord } from '@/lib/api/scores';
import { formatRecord, modeHref, type GameMode } from '@/lib/games';
import { ModeCard } from './ModeCard';

interface Props {
  modes: GameMode[];
  records: GameRecord[];
  lessonId?: string;
  showRecords: boolean;
}

// Sous lg : cartes de largeur fixe et défilement horizontal.
// À partir de lg : toutes visibles, celle qui a le survol ou le focus grandit.
export function ModeCardRow({ modes, records, lessonId, showRecords }: Props) {
  return (
    <ul className="flex items-end gap-2.5 overflow-x-auto p-1 pb-3 lg:h-80 lg:overflow-visible">
      {modes.map((mode, i) => {
        const best = records.find(r => r.gameType === mode.slug)?.best;
        return (
          <li
            key={mode.slug}
            className="h-60 w-40 shrink-0 transition-[flex-grow,height] duration-200 ease-[cubic-bezier(.7,0,.3,1)] motion-reduce:transition-none lg:w-auto lg:min-w-0 lg:max-w-60 lg:flex-1 lg:focus-within:h-72 lg:focus-within:flex-[1.5] lg:hover:h-72 lg:hover:flex-[1.5]"
          >
            <ModeCard mode={mode} number={i + 1} href={modeHref(mode, lessonId)} record={showRecords ? formatRecord(mode, best) : null} />
          </li>
        );
      })}
    </ul>
  );
}

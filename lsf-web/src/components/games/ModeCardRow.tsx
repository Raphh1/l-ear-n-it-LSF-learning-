import type { GameRecord } from '@/lib/api/scores';
import { formatRecord, modeHref, type GameMode } from '@/lib/games';
import { ModeCard } from './ModeCard';

interface Props {
  modes: GameMode[];
  records: GameRecord[];
  lessonId?: string;
  showRecords: boolean;
}

// Sous xl : cartes de largeur fixe et défilement horizontal.
// À partir de xl : toutes visibles, celle qui a le survol ou le focus grandit.
export function ModeCardRow({ modes, records, lessonId, showRecords }: Props) {
  return (
    <ul className="flex items-end gap-2.5 overflow-x-auto p-1 pb-3 xl:h-[19rem] xl:overflow-visible">
      {modes.map((mode, i) => {
        const best = records.find(r => r.gameType === mode.slug)?.best;
        return (
          <li
            key={mode.slug}
            className="h-60 w-36 shrink-0 transition-[flex-grow,height] duration-200 ease-[cubic-bezier(.7,0,.3,1)] motion-reduce:transition-none xl:w-auto xl:min-w-0 xl:max-w-60 xl:flex-1 xl:focus-within:h-72 xl:focus-within:flex-[1.5] xl:hover:h-72 xl:hover:flex-[1.5]"
          >
            <ModeCard mode={mode} number={i + 1} href={modeHref(mode, lessonId)} record={showRecords ? formatRecord(mode, best) : null} />
          </li>
        );
      })}
    </ul>
  );
}

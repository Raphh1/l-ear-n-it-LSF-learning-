import { cn } from '@/lib/utils';
import { ArcadeTitle } from '../ArcadeTitle';
import { CutBlock } from '../CutBlock';
import { SkewButton } from '../SkewButton';
import type { ArcadeColor } from '../palette';
import type { MenuItem } from './types';

// Voile des tuiles de chiffres : il éclaircit sous le texte noir et assombrit sous le texte blanc,
// pour ne jamais baisser le contraste du texte
const statVeil: Partial<Record<ArcadeColor, string>> = {
  magenta: 'bg-night/15',
  night: 'bg-white/10',
};

export function MenuPreview({ item }: { item: MenuItem }) {
  const { preview } = item;

  return (
    <CutBlock as="section" color={item.color} cut="lg" aria-label="Aperçu" className="relative flex h-full min-h-72 flex-col overflow-hidden p-6 md:p-8">
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-2 font-title text-[14rem] font-extrabold uppercase italic leading-none opacity-15">
        {preview.letter}
      </span>

      <span className="text-xs font-bold uppercase tracking-wide opacity-85">{preview.kicker}</span>
      <ArcadeTitle as="h2" size="lg" className="mt-1 mb-5 max-w-md">{preview.title}</ArcadeTitle>

      <dl className="relative mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {preview.stats.map(stat => (
          <div key={stat.label} className={cn('flex flex-col-reverse px-3 py-2.5', statVeil[item.color] ?? 'bg-white/35')}>
            <dt className="text-xs font-bold">{stat.label}</dt>
            <dd className="truncate font-title text-3xl font-extrabold italic leading-none">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {preview.chips && (
        <ul aria-label="Modes" className="relative mb-6 flex flex-wrap gap-1.5">
          {preview.chips.map(chip => (
            <li key={chip} className="bg-night px-2.5 py-1 font-title text-sm font-extrabold uppercase italic text-white">{chip}</li>
          ))}
        </ul>
      )}

      <SkewButton href={item.href} className={cn('relative mt-auto self-start', item.color === 'night' && 'bg-yellow text-night')}>{preview.action}</SkewButton>
    </CutBlock>
  );
}

import { cn } from '@/lib/utils';
import { ArcadeTitle } from '../ArcadeTitle';
import { CutBlock } from '../CutBlock';
import { SkewButton } from '../SkewButton';
import type { MenuItem } from './types';

export function MenuPreview({ item }: { item: MenuItem }) {
  const { preview } = item;

  return (
    <CutBlock as="section" color={item.color} cut="lg" aria-label="Aperçu" className="relative flex h-full min-h-72 flex-col overflow-hidden p-6 md:p-8">
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-2 font-title text-[14rem] font-extrabold uppercase italic leading-none opacity-15">
        {preview.letter}
      </span>

      <span className="text-xs font-bold uppercase tracking-wide opacity-85">{preview.kicker}</span>
      <ArcadeTitle as="h2" size="lg" className="mt-1 mb-5 max-w-md">{preview.title}</ArcadeTitle>

      <dl className="mb-6 flex flex-wrap gap-x-6 gap-y-2">
        {preview.stats.map(stat => (
          <div key={stat.label} className="flex flex-col-reverse">
            <dt className="text-xs font-bold">{stat.label}</dt>
            <dd className="font-title text-3xl font-extrabold italic leading-none">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <SkewButton href={item.href} className={cn('mt-auto self-start', item.color === 'night' && 'bg-yellow text-night')}>{preview.action}</SkewButton>
    </CutBlock>
  );
}

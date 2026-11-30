import { CutBlock } from '@/components/arcade/CutBlock';
import type { ArcadeColor } from '@/components/arcade/palette';
import type { ModuleSummary } from '@/lib/moduleSummary';

const fr = (n: number) => n.toLocaleString('fr-FR');

export function ModulesSummary({ summary }: { summary: ModuleSummary }) {
  const stats: { label: string; value: string; color: ArcadeColor }[] = [
    { label: 'Étoiles gagnées', value: `${fr(summary.starsEarned)} / ${fr(summary.starsMax)}`, color: 'yellow' },
    { label: 'Modules commencés', value: `${fr(summary.started)} / ${fr(summary.total)}`, color: 'blue' },
    { label: 'Boss battus', value: fr(summary.bossesWon), color: 'magenta' },
  ];

  return (
    <section aria-label="Ta progression" className="grid gap-3 sm:grid-cols-3">
      {stats.map(stat => (
        <CutBlock key={stat.label} color={stat.color} className="relative flex flex-col-reverse overflow-hidden px-5 py-4">
          <span className="text-sm font-bold">{stat.label}</span>
          <span className="font-title text-4xl font-extrabold italic leading-none">{stat.value}</span>
        </CutBlock>
      ))}
    </section>
  );
}

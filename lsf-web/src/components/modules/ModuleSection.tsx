import type { ReactNode } from 'react';
import type { Module } from '@/lib/types';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { ModuleCard } from './ModuleCard';

interface Props {
  id: string;
  title: ReactNode;
  description: string;
  modules: Module[];
}

export function ModuleSection({ id, title, description, modules }: Props) {
  return (
    <section id={id} className="flex scroll-mt-28 flex-col gap-5">
      <div className="flex flex-col gap-2 border-b-2 border-night pb-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <ArcadeTitle as="h2" size="lg">{title}</ArcadeTitle>
          <span className="font-title text-base font-extrabold uppercase italic text-night/60">
            {modules.length} module{modules.length > 1 ? 's' : ''}
          </span>
        </div>
        <p className="max-w-2xl text-night/75">{description}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map(module => <ModuleCard key={module.id} module={module} />)}
      </div>
    </section>
  );
}

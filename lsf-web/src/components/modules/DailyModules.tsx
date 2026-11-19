'use client';

import type { Module } from '@/lib/types';
import { ModuleCard } from '@/components/modules/ModuleCard';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { Skeleton } from '@/components/arcade/Skeleton';

function dateHash(date: string): number {
  return Math.abs(date.split('').reduce((acc, c) => (Math.imul(acc, 31) + c.charCodeAt(0)) | 0, 0));
}

export function getDailyModules(modules: Module[]): Module[] {
  const today = new Date().toISOString().split('T')[0];
  const seed  = dateHash(today);

  return ([1, 2, 3] as const).flatMap(level => {
    const pool = modules.filter(m => m.level === level && !m.hasPhraseLessons && m.lessonCount > 0);
    if (pool.length === 0) return [];
    return [pool[seed % pool.length]];
  });
}

export function DailyModules({ modules, isLoading }: { modules: Module[]; isLoading: boolean }) {
  const daily = getDailyModules(modules);

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <ArcadeTitle as="h2" size="lg">Modules du jour</ArcadeTitle>
        <p className="text-night/75">Un module par niveau, renouvelé chaque jour.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {isLoading
          ? [1, 2, 3].map(i => <Skeleton key={i} className="h-52" />)
          : daily.map(module => <ModuleCard key={module.id} module={module} />)}
      </div>
    </section>
  );
}

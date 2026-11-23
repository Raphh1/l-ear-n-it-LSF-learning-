'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { type ModuleProgress } from '@/lib/profile';
import { cn } from '@/lib/utils';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { Skeleton } from '@/components/arcade/Skeleton';
import { GameProgress } from '@/components/game/GameProgress';
import { ProfileSection } from './ProfileSection';

interface Props {
  moduleProgress: ModuleProgress[];
  totalModules: number;
  modulesStarted: number;
  isLoading: boolean;
}

export function ModuleProgressList({ moduleProgress, totalModules, modulesStarted, isLoading }: Props) {
  const started = moduleProgress.filter(item => item.completedLessons > 0);

  return (
    <ProfileSection
      title="Progression par module"
      aside={isLoading ? '—' : `${modulesStarted} / ${totalModules} commencé${modulesStarted > 1 ? 's' : ''}`}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : started.length === 0 ? (
        <p className="bg-white p-6 text-center font-bold">
          Aucun module commencé pour l&apos;instant.{' '}
          <Link href="/modules" className="underline decoration-2 underline-offset-4">Voir les modules</Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {started.map((item) => {
            const done = item.percent === 100;
            return (
              <li key={item.module.id}>
                <Link href={`/modules/${item.module.id}`} className={cn('group flex items-center gap-4 p-4', done ? 'bg-green' : 'bg-white hover:bg-night/10')}>
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-title text-lg font-extrabold uppercase italic">{item.module.title}</span>
                      <SegmentMeter value={item.module.level} label="Niveau du module" />
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="flex-1 bg-chalk">
                        <GameProgress value={item.percent} label={`Leçons terminées dans ${item.module.title}`} />
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{item.completedLessons}/{item.totalLessons}</span>
                    </span>
                  </span>
                  {done && <span className="shrink-0 bg-chalk px-2 py-0.5 text-sm font-bold">Terminé</span>}
                  <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={2.5} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </ProfileSection>
  );
}

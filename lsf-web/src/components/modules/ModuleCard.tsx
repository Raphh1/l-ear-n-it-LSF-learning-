import Link from 'next/link';
import { MessageSquareText, Star } from 'lucide-react';
import type { Module } from '@/lib/types';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { surfaceClass } from '@/components/arcade/palette';

export const levelLabels: Record<number, string> = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };

export function ModuleCard({ module }: { module: Module }) {
  const isPhrases = module.hasPhraseLessons;
  const progress = module.progress;

  return (
    <Link
      href={`/modules/${module.id}`}
      className="group block h-full transition-transform duration-150 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <CutBlock color="chalk" className="flex h-full flex-col">
        <div className={`flex items-center justify-between gap-2 px-4 py-2 font-title text-sm font-extrabold uppercase italic ${surfaceClass[isPhrases ? 'blue' : 'yellow']}`}>
          <span className="flex items-center gap-1.5">
            {isPhrases && <MessageSquareText className="h-4 w-4" aria-hidden="true" />}
            {isPhrases ? 'Phrases' : 'Vocabulaire'}
          </span>
          <span>{module.lessonCount} leçon{module.lessonCount > 1 ? 's' : ''}</span>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <ArcadeTitle as="h3" size="md" className="group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
            {module.title}
          </ArcadeTitle>
          {module.description && <p className="line-clamp-2 leading-snug text-night/75">{module.description}</p>}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-sm font-bold">
            <span className="flex items-center gap-2">
              <SegmentMeter value={module.level} label="Niveau du module" />
              {levelLabels[module.level] ?? 'Débutant'}
            </span>
            {progress && (
              <span className="flex items-center gap-2">
                {progress.bossUnlocked && (
                  <CutBlock as="span" color="magenta" cut="sm" className="px-2 py-0.5 font-title text-xs font-extrabold uppercase italic">
                    Boss prêt
                  </CutBlock>
                )}
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow stroke-night" strokeWidth={2.5} aria-hidden="true" />
                  {progress.starsEarned} / {progress.starsMax} étoiles
                </span>
              </span>
            )}
          </div>
        </div>
      </CutBlock>
    </Link>
  );
}

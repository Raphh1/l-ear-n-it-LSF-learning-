'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { modulesApi } from '@/lib/api/modules';
import { modeHref, type GameMode } from '@/lib/games';
import { cn } from '@/lib/utils';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { Skeleton } from '@/components/arcade/Skeleton';
import { SkewButton } from '@/components/arcade/SkewButton';
import { Stars } from '@/components/arcade/Stars';
import type { LessonSummary, Module } from '@/lib/types';

interface Props {
  module: Module;
  mode: GameMode;
  isOpen: boolean;
  onToggle: () => void;
}

export function LessonPicker({ module, mode, isOpen, onToggle }: Props) {
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const isPhraseGame = mode.lessonType === 'phrases';

  // Chargées à la première ouverture, y compris pour le module ouvert par défaut
  useEffect(() => {
    if (!isOpen || lessons !== null) return;
    modulesApi.getById(module.id)
      .then(detail => setLessons(detail.lessons))
      .catch(() => setLessons([]));
  }, [isOpen, lessons, module.id]);

  const playable = (lessons ?? []).filter(l => (isPhraseGame ? l.lessonType === 'phrases' : l.lessonType !== 'phrases'));

  return (
    <div>
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className={cn('flex w-full items-center justify-between gap-4 px-5 py-4 text-left', isOpen ? 'bg-night text-white' : 'bg-chalk hover:bg-night/10')}
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-title text-xl font-extrabold uppercase italic leading-tight">{module.title}</span>
          <span className="flex items-center gap-3 text-sm font-bold">
            <SegmentMeter value={module.level} label="Niveau du module" tone={isOpen ? 'white' : 'night'} />
            {module.lessonCount} leçon{module.lessonCount > 1 ? 's' : ''}
          </span>
        </span>
        {isOpen ? <ChevronUp className="h-6 w-6 shrink-0" aria-hidden="true" /> : <ChevronDown className="h-6 w-6 shrink-0" aria-hidden="true" />}
      </button>

      {isOpen && (
        <ul className="flex flex-col gap-2 border-l-4 border-night py-3 pl-4">
          {lessons === null && [1, 2, 3].map(i => <li key={i}><Skeleton className="h-14" /></li>)}
          {lessons !== null && playable.length === 0 && (
            <li className="py-2 font-bold">{isPhraseGame ? 'Aucune leçon de phrases dans ce module.' : 'Aucune leçon disponible.'}</li>
          )}
          {playable.map(lesson => {
            const count = isPhraseGame ? lesson.phraseCount : lesson.signCount;
            const disabled = isPhraseGame ? count < 1 : count < 2;
            return (
              <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-3 bg-chalk px-4 py-3">
                <span className="flex min-w-0 flex-col">
                  <span className="font-bold">{lesson.title}</span>
                  <span className="text-sm text-night/70">
                    {count} {isPhraseGame ? 'phrase' : 'signe'}{count > 1 ? 's' : ''} · {lesson.xpReward} XP
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-4">
                  {lesson.progress && <Stars count={lesson.progress.stars} size="sm" />}
                  {disabled ? (
                    <span className="flex items-center gap-1.5 text-sm font-bold text-night/70">
                      <Lock className="h-4 w-4" aria-hidden="true" /> {isPhraseGame ? 'Aucune phrase' : 'Pas assez de signes'}
                    </span>
                  ) : (
                    <SkewButton href={modeHref(mode, lesson.id)} className="px-4 py-1.5 text-base">Jouer</SkewButton>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

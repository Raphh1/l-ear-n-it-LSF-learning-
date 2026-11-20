'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { modulesApi } from '@/lib/api/modules';
import { findMode } from '@/lib/games';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { Skeleton } from '@/components/arcade/Skeleton';
import { LessonPicker } from '@/components/games/LessonPicker';
import type { Module } from '@/lib/types';

export default function GameLessonSelectPage() {
  const { game } = useParams<{ game: string }>();
  const router = useRouter();
  const mode = findMode(game);
  const lessonType = mode?.lessonType ?? null;
  const [modules, setModules] = useState<Module[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [openModuleId, setOpenModuleId] = useState<number | null>(null);

  useEffect(() => {
    // Jeu inconnu, ou jeu qui ne se joue pas sur une leçon : rien à choisir ici
    if (!lessonType) {
      router.replace('/jeux');
      return;
    }
    modulesApi.getAll()
      .then(data => {
        const forGame = data
          .filter(m => (lessonType === 'phrases' ? m.hasPhraseLessons : !m.hasPhraseLessons))
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setModules(forGame);
        setOpenModuleId(forGame[0]?.id ?? null);
      })
      .finally(() => setIsLoading(false));
  }, [lessonType, router]);

  if (!mode || !lessonType) return null;

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <ArcadeBackLink href="/jeux">Jeux</ArcadeBackLink>

        <ArcadeHeader watermark="Jouer" kicker="Jouer" kickerColor={mode.color} title={mode.title}>
          Choisis une leçon pour commencer.
        </ArcadeHeader>

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20" />)}
          </div>
        ) : modules.length === 0 ? (
          <p className="bg-white py-16 text-center font-bold">Aucun module disponible.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {modules.map(module => (
              <LessonPicker
                key={module.id}
                module={module}
                mode={mode}
                isOpen={openModuleId === module.id}
                onToggle={() => setOpenModuleId(openModuleId === module.id ? null : module.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

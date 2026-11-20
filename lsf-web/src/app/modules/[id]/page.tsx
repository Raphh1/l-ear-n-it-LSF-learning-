'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Star } from 'lucide-react';
import { modulesApi } from '@/lib/api/modules';
import { useAuthStore } from '@/store/authStore';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { Skeleton } from '@/components/arcade/Skeleton';
import { BossRow } from '@/components/modules/BossRow';
import { LessonRow } from '@/components/modules/LessonRow';
import { levelLabels } from '@/components/modules/ModuleCard';
import type { ModuleDetail } from '@/lib/types';

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const [module, setModule] = useState<ModuleDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Rechargé quand la session change : les étoiles et les cadenas en dépendent
  useEffect(() => {
    modulesApi.getById(Number(id))
      .then(setModule)
      .catch(() => router.push('/modules'))
      .finally(() => setIsLoading(false));
  }, [id, user?.id, router]);

  if (isLoading) {
    return (
      <div className="px-4 py-10 md:px-6 md:py-14">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-16 w-80" />
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      </div>
    );
  }

  if (!module) return null;

  const isPhrases = module.lessons.some(l => l.lessonType === 'phrases');
  const progress = module.progress;

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <ArcadeBackLink href="/modules">Modules</ArcadeBackLink>

        <ArcadeHeader watermark="Module" kicker={isPhrases ? 'Phrases' : 'Vocabulaire'} kickerColor={isPhrases ? 'blue' : 'yellow'} title={module.title}>
          {module.description}
        </ArcadeHeader>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-bold">
          <span>{module.lessons.length} leçon{module.lessons.length > 1 ? 's' : ''}</span>
          <span className="flex items-center gap-2">
            <SegmentMeter value={module.level} label="Niveau du module" /> {levelLabels[module.level] ?? 'Débutant'}
          </span>
          {progress && progress.starsMax > 0 && (
            <span className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-yellow stroke-night" strokeWidth={2.5} aria-hidden="true" />
              {progress.starsEarned} / {progress.starsMax} étoiles
            </span>
          )}
        </div>

        {module.lessons.length === 0 ? (
          <p className="bg-white py-12 text-center font-bold">Aucune leçon pour l&apos;instant.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {module.lessons.map((lesson, i) => (
              <li key={lesson.id}><LessonRow lesson={lesson} number={i + 1} /></li>
            ))}
            <li className="mt-3"><BossRow progress={progress} isVisitor={!user} href={`/jeux/boss/${module.id}`} /></li>
          </ol>
        )}
      </div>
    </div>
  );
}

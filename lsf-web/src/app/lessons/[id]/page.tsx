'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { lessonsApi } from '@/lib/api/lessons';
import { scoresApi, type GameRecord } from '@/lib/api/scores';
import { modesForLesson } from '@/lib/games';
import { useAuthStore } from '@/store/authStore';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { Skeleton } from '@/components/arcade/Skeleton';
import { Stars } from '@/components/arcade/Stars';
import { ModeCardRow } from '@/components/games/ModeCardRow';
import { LessonSignCard } from '@/components/signs/LessonSignCard';
import type { LessonDetail } from '@/lib/types';

const signModes = modesForLesson('signs');

export default function LessonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Rechargé quand la session change : les étoiles en dépendent
  useEffect(() => {
    lessonsApi.getById(id)
      .then(setLesson)
      .catch(() => router.push('/modules'))
      .finally(() => setIsLoading(false));
  }, [id, user?.id, router]);

  useEffect(() => {
    if (!user) return;
    scoresApi.getMyRecords(id).then(setRecords).catch(() => {});
  }, [id, user]);

  if (isLoading) {
    return (
      <div className="px-4 py-10 md:px-6 md:py-14">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-16 w-80" />
          <Skeleton className="h-60" />
        </div>
      </div>
    );
  }

  if (!lesson) return null;

  const signCount = lesson.signs.length;

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="flex flex-col gap-6">
          <ArcadeBackLink href={`/modules/${lesson.moduleId}`}>Module</ArcadeBackLink>

          <ArcadeHeader watermark="Leçon" kicker="Leçon" title={lesson.title}>{lesson.description}</ArcadeHeader>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-bold">
            <span>{signCount} signe{signCount > 1 ? 's' : ''}</span>
            <span>{lesson.xpReward} XP</span>
            {lesson.progress && <Stars count={lesson.progress.stars} />}
          </div>
        </div>

        <section className="flex flex-col gap-4">
          <ArcadeTitle as="h2" size="lg">Choisis ton mode</ArcadeTitle>
          {signCount >= 2 ? (
            <ModeCardRow modes={signModes} records={user ? records : []} lessonId={lesson.id} showRecords={!!user} />
          ) : (
            <p className="bg-white p-6 font-bold">Il faut au moins 2 signes pour jouer.</p>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <ArcadeTitle as="h2" size="lg">Les signes de la leçon</ArcadeTitle>
          {signCount > 0 ? (
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
              {lesson.signs.map(sign => <LessonSignCard key={sign.id} sign={sign} />)}
            </div>
          ) : (
            <p className="bg-white p-6 font-bold">Aucun signe dans cette leçon pour l&apos;instant.</p>
          )}
        </section>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { phrasesApi } from '@/lib/api/phrases';
import { scoresApi, type GameRecord } from '@/lib/api/scores';
import { modesForLesson } from '@/lib/games';
import { useAuthStore } from '@/store/authStore';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { Skeleton } from '@/components/arcade/Skeleton';
import { SkewButton } from '@/components/arcade/SkewButton';
import { GameProgress } from '@/components/game/GameProgress';
import { ModeCardRow } from '@/components/games/ModeCardRow';
import { PhraseCard } from '@/components/phrases/PhraseCard';
import type { PhraseLesson } from '@/lib/types';

const phraseModes = modesForLesson('phrases');

export default function LeconPhrasesPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useAuthStore(s => s.user);

  const [lesson, setLesson] = useState<PhraseLesson | null>(null);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    phrasesApi.getByLesson(id)
      .then(setLesson)
      .catch(() => router.push('/modules'))
      .finally(() => setIsLoading(false));
  }, [id, router]);

  useEffect(() => {
    if (!user) return;
    scoresApi.getMyRecords(id).then(setRecords).catch(() => {});
  }, [id, user]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!lesson) return;
      if (e.key === 'ArrowRight') setCurrentIndex((i) => Math.min(i + 1, lesson.phrases.length - 1));
      if (e.key === 'ArrowLeft') setCurrentIndex((i) => Math.max(i - 1, 0));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lesson]);

  if (isLoading) {
    return (
      <div className="px-4 py-10 md:px-6 md:py-14">
        <div className="mx-auto flex max-w-2xl flex-col gap-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-16 w-80" />
          <Skeleton className="h-32" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (!lesson) return null;

  const total = lesson.phrases.length;
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === total - 1;

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <ArcadeBackLink href="/modules">Modules</ArcadeBackLink>

        <ArcadeHeader watermark="Phrases" kicker="Phrases" kickerColor="blue" title={lesson.title}>
          {total} phrase{total > 1 ? 's' : ''} · {lesson.xpReward} XP
        </ArcadeHeader>

        {total === 0 ? (
          <p className="bg-white p-6 font-bold">Aucune phrase dans cette leçon pour l&apos;instant.</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-bold">Phrase {currentIndex + 1} / {total}</span>
              <GameProgress value={((currentIndex + 1) / total) * 100} label="Progression dans la leçon" />
            </div>

            <PhraseCard key={currentIndex} phrase={lesson.phrases[currentIndex]} />

            <div className="flex items-center justify-between gap-4 border-t-2 border-night pt-6">
              <SkewButton onClick={() => setCurrentIndex((i) => i - 1)} disabled={isFirst} className="bg-white text-night">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Précédente
              </SkewButton>
              {!isLast && (
                <SkewButton onClick={() => setCurrentIndex((i) => i + 1)}>
                  Suivante <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </SkewButton>
              )}
            </div>

            <section className="flex flex-col gap-4">
              <ArcadeTitle as="h2" size="lg">{isLast ? "À toi de jouer" : "S'entraîner directement"}</ArcadeTitle>
              <ModeCardRow modes={phraseModes} records={user ? records : []} lessonId={lesson.id} showRecords={!!user} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}

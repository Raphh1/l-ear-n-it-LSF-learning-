'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Hand } from 'lucide-react';
import { lessonsApi } from '@/lib/api/lessons';
import { progressApi, type CompleteLessonResponse } from '@/lib/api/progress';
import { scoresApi } from '@/lib/api/scores';
import { completionNote, completionXp } from '@/lib/gameFeedback';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { cn } from '@/lib/utils';
import { useProgressStore } from '@/store/progressStore';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GameProgress } from '@/components/game/GameProgress';
import { Leaderboard } from '@/components/leaderboard/Leaderboard';
import { SignMedia } from '@/components/signs/SignMedia';
import type { LessonDetail, SignInLesson } from '@/lib/types';

type CardType = 'image' | 'word';

interface MemoryCard {
  id: string;
  // Même pairId pour les 2 cartes d'une paire (l'id du signe)
  pairId: string;
  type: CardType;
  sign: SignInLesson;
}

function buildCards(signs: SignInLesson[]): MemoryCard[] {
  const cards: MemoryCard[] = [];
  signs.slice(0, 8).forEach((sign) => {
    cards.push({ id: `img-${sign.id}`, pairId: sign.id, type: 'image', sign });
    cards.push({ id: `word-${sign.id}`, pairId: sign.id, type: 'word', sign });
  });
  return cards.sort(() => Math.random() - 0.5);
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface MemCardProps {
  card: MemoryCard;
  number: number;
  isFlipped: boolean;
  isMatched: boolean;
  onClick: () => void;
}

function MemCard({ card, number, isFlipped, isMatched, onClick }: MemCardProps) {
  const reduced = useReducedMotion();
  const visible = isFlipped || isMatched;
  const label = !visible
    ? `Carte ${number}, face cachée`
    : `Carte ${number}, ${card.type === 'word' ? card.sign.word : 'signe'}${isMatched ? ', paire trouvée' : ''}`;

  return (
    <button onClick={onClick} disabled={visible} aria-label={label} className="relative aspect-square w-full" style={{ perspective: 600 }}>
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: visible ? 180 : 0 }}
        transition={{ duration: reduced ? 0 : 0.35, ease: 'easeInOut' }}
      >
        <div className="cut absolute inset-0 flex items-center justify-center bg-night text-yellow" style={{ backfaceVisibility: 'hidden' }}>
          <Hand className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
        </div>

        <div
          className={cn('absolute inset-0 overflow-hidden border-2', isMatched ? 'border-green bg-green' : 'border-night bg-white')}
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          {card.type === 'word' ? (
            <span className="flex h-full w-full items-center justify-center p-2 text-center font-title text-base font-extrabold uppercase italic leading-tight [overflow-wrap:anywhere] sm:text-xl">
              {card.sign.word}
            </span>
          ) : (
            <SignMedia sign={card.sign} />
          )}
        </div>
      </motion.div>
    </button>
  );
}

type Phase = 'playing' | 'result';

export default function MemoirePage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const refreshProgress = useProgressStore(s => s.fetch);

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [seconds, setSeconds] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [completion, setCompletion] = useState<CompleteLessonResponse | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    lessonsApi.getById(lessonId)
      .then((data) => {
        setLesson(data);
        setCards(buildCards(data.signs));
      })
      .catch(() => router.push('/jeux/memoire'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  useEffect(() => {
    if (!isLoading && phase === 'playing') {
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isLoading, phase]);

  function handleCardClick(cardId: string) {
    if (isLocked || flipped.includes(cardId) || matched.has(cardId)) return;

    const newFlipped = [...flipped, cardId];
    if (newFlipped.length === 1) {
      setFlipped(newFlipped);
      return;
    }

    setFlipped(newFlipped);
    setMoves((m) => m + 1);
    setIsLocked(true);

    const [c1, c2] = newFlipped.map(id => cards.find(c => c.id === id)!);
    if (c1.pairId !== c2.pairId) {
      setTimeout(() => {
        setFlipped([]);
        setIsLocked(false);
      }, 1000);
      return;
    }

    const newMatched = new Set(matched);
    newMatched.add(c1.id);
    newMatched.add(c2.id);
    setMatched(newMatched);
    setFlipped([]);
    setIsLocked(false);

    if (newMatched.size === cards.length) {
      if (timerRef.current) clearInterval(timerRef.current);
      const pairs = cards.length / 2;
      progressApi.completeLesson(lessonId, pairs, pairs)
        .then((res) => { setCompletion(res); refreshProgress(); })
        .catch(() => {});
      // moves ne compte pas encore ce dernier coup
      scoresApi.submit('memoire', lessonId, pairs, { correctCount: pairs, wrongCount: moves + 1 - pairs }).catch(() => {});
      setPhase('result');
    }
  }

  function handleRestart() {
    if (!lesson) return;
    if (timerRef.current) clearInterval(timerRef.current);
    setCards(buildCards(lesson.signs));
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setSeconds(0);
    setPhase('playing');
    setIsLocked(false);
    setCompletion(null);
  }

  if (isLoading) return <GameLoader label="Mélange des cartes..." />;

  if (!lesson) return null;

  const totalPairs = cards.length / 2;

  if (phase === 'result') {
    return (
      <div className="px-4 py-8 md:px-6 md:py-10">
        <div className="mx-auto max-w-xl">
          <GameEnd
            title="Toutes les paires trouvées !"
            score={moves}
            scoreSuffix={moves > 1 ? 'coups' : 'coup'}
            scoreLabel={`${totalPairs} paires en ${formatTime(seconds)}`}
            stars={starsForPercent(accuracyPercent(totalPairs, moves))}
            xpEarned={completionXp(completion)}
            xpTotalAfter={completion?.newXpTotal}
            onReplay={handleRestart}
            continueHref={`/lessons/${lessonId}`}
            extra={
              <>
                {completionNote(completion) && <p className="font-bold">{completionNote(completion)}</p>}
                <div className="w-full max-w-sm">
                  <Leaderboard game="memoire" lessonId={lessonId} unit="paires" />
                </div>
              </>
            }
          />
        </div>
      </div>
    );
  }

  const matchedPairs = matched.size / 2;

  return (
    <div className="px-4 py-8 md:px-6 md:py-10">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <GameHeader
          backHref="/jeux/memoire"
          title="Mémoire"
          color="night"
          right={<span className="flex gap-3"><span>{formatTime(seconds)}</span><span>{moves} coup{moves > 1 ? 's' : ''}</span></span>}
        />

        <div className="flex flex-col gap-2">
          <div className="flex justify-between gap-3 text-sm font-bold">
            <span className="truncate">{lesson.title}</span>
            <span className="shrink-0">{matchedPairs} / {totalPairs} paires</span>
          </div>
          <GameProgress value={(matchedPairs / totalPairs) * 100} />
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {cards.map((card, i) => (
            <MemCard
              key={card.id}
              card={card}
              number={i + 1}
              isFlipped={flipped.includes(card.id)}
              isMatched={matched.has(card.id)}
              onClick={() => handleCardClick(card.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

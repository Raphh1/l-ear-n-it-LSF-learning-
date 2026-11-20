'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer } from 'lucide-react';
import { lessonsApi } from '@/lib/api/lessons';
import { scoresApi, countAnswers } from '@/lib/api/scores';
import { revisionApi } from '@/lib/api/revision';
import { progressApi } from '@/lib/api/progress';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { cn } from '@/lib/utils';
import { useProgressStore } from '@/store/progressStore';
import { CutBlock } from '@/components/arcade/CutBlock';
import { ChoiceButton, type ChoiceState } from '@/components/game/ChoiceButton';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { GameProgress } from '@/components/game/GameProgress';
import { SignFrame } from '@/components/game/SignFrame';
import { useCombo } from '@/components/game/useCombo';
import { Leaderboard } from '@/components/leaderboard/Leaderboard';
import { SignMedia } from '@/components/signs/SignMedia';
import type { LessonDetail, SignInLesson } from '@/lib/types';

const XP_PER_CORRECT = 3;

const INITIAL_TIME = 30;
const TIME_BONUS = 5;

interface Question {
  target: SignInLesson;
  choices: SignInLesson[];
  correctId: string;
}

function buildQuestion(target: SignInLesson, allSigns: SignInLesson[]): Question {
  const wrong = allSigns
    .filter((s) => s.id !== target.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const choices = [...wrong, target].sort(() => Math.random() - 0.5);
  return { target, choices, correctId: target.id };
}

function resultTitle(score: number) {
  if (score >= 20) return 'Incroyable !';
  if (score >= 10) return 'Très bien !';
  if (score >= 5) return 'Pas mal !';
  return "Continue à t'entraîner !";
}

type Phase = 'playing' | 'result';

export default function SurviePage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const combo = useCombo();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [phase, setPhase] = useState<Phase>('playing');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(INITIAL_TIME);
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bonusKey, setBonusKey] = useState(0);
  const [xpTotalAfter, setXpTotalAfter] = useState<number | null>(null);

  const addXp = useProgressStore((s) => s.addXp);
  const poolRef = useRef<SignInLesson[]>([]);
  const signsRef = useRef<SignInLesson[]>([]);
  const attemptsRef = useRef<{ signId: string; isCorrect: boolean }[]>([]);

  function pickNext(signs: SignInLesson[]) {
    if (poolRef.current.length === 0) {
      poolRef.current = [...signs].sort(() => Math.random() - 0.5);
    }
    const target = poolRef.current.pop()!;
    setQuestion(buildQuestion(target, signs));
    setSelectedId(null);
  }

  useEffect(() => {
    lessonsApi.getById(lessonId)
      .then((data) => {
        setLesson(data);
        signsRef.current = data.signs;
        poolRef.current = [...data.signs].sort(() => Math.random() - 0.5);
        const target = poolRef.current.pop()!;
        setQuestion(buildQuestion(target, data.signs));
      })
      .catch(() => router.push('/jeux/survie'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  // Chrono : 1 tick par seconde pendant la partie
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Fin de partie quand le chrono arrive à 0
  useEffect(() => {
    if (timeLeft === 0 && phase === 'playing') {
      const xp = score * XP_PER_CORRECT;
      scoresApi.submit('survie', lessonId, score, countAnswers(attemptsRef.current)).catch(() => {});
      revisionApi.submitAttempts(attemptsRef.current).catch(() => {});
      if (xp > 0) {
        progressApi.awardXp(xp).then((res) => setXpTotalAfter(res.newXpTotal)).catch(() => {});
        addXp(xp);
      }
      setPhase('result');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  function handleSelect(id: string) {
    if (selectedId !== null || !question || phase !== 'playing') return;
    setSelectedId(id);

    const isCorrect = id === question.correctId;
    combo.register(isCorrect);
    attemptsRef.current.push({ signId: question.target.id, isCorrect });
    if (isCorrect) {
      setScore((s) => s + 1);
      setTimeLeft((t) => t + TIME_BONUS);
      setBonusKey((k) => k + 1);
      setTimeout(() => pickNext(signsRef.current), 500);
    } else {
      setTimeout(() => pickNext(signsRef.current), 700);
    }
  }

  function handleRestart() {
    if (!lesson) return;
    poolRef.current = [...lesson.signs].sort(() => Math.random() - 0.5);
    const target = poolRef.current.pop()!;
    setQuestion(buildQuestion(target, lesson.signs));
    setSelectedId(null);
    setScore(0);
    setTimeLeft(INITIAL_TIME);
    setPhase('playing');
    setBonusKey(0);
    setXpTotalAfter(null);
    combo.reset();
    attemptsRef.current = [];
  }

  if (isLoading) return <GameLoader label="Prépare-toi..." />;

  if (!lesson || !question) return null;

  if (phase === 'result') {
    const { correctCount } = countAnswers(attemptsRef.current);
    return (
      <GamePage>
        <GameEnd
          title={resultTitle(score)}
          score={score}
          scoreSuffix={score > 1 ? 'signes' : 'signe'}
          scoreLabel={`${attemptsRef.current.length} réponse${attemptsRef.current.length > 1 ? 's' : ''} données`}
          stars={starsForPercent(accuracyPercent(correctCount, attemptsRef.current.length))}
          xpEarned={score * XP_PER_CORRECT}
          xpTotalAfter={xpTotalAfter}
          bestCombo={combo.best}
          onReplay={handleRestart}
          continueHref="/jeux/survie"
          continueLabel="Changer de leçon"
          extra={
            <div className="w-full max-w-sm">
              <Leaderboard game="survie" lessonId={lessonId} unit="signes" />
            </div>
          }
        />
      </GamePage>
    );
  }

  const isAnswered = selectedId !== null;
  const isLow = timeLeft <= 10;

  function stateOf(id: string): ChoiceState {
    if (!isAnswered) return 'idle';
    if (id === question!.correctId) return 'correct';
    return id === selectedId ? 'wrong' : 'dim';
  }

  return (
    <GamePage>
      <GameHeader
        backHref="/jeux/survie"
        title="Survie"
        right={<span>{score} signe{score > 1 ? 's' : ''}</span>}
        combo={combo.multiplier}
      />

      {/* Le bloc du chrono passe à l'orange sous 10 s, pas toute la page */}
      <CutBlock color={isLow ? 'orange' : 'chalk'} className="relative flex flex-col items-center gap-3 px-4 py-4">
        <AnimatePresence>
          {bonusKey > 0 && (
            <motion.span
              key={bonusKey}
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 0, y: -40 }}
              exit={{}}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-2 select-none bg-green px-2 font-title text-xl font-extrabold"
            >
              +{TIME_BONUS} s
            </motion.span>
          )}
        </AnimatePresence>

        <p className="flex items-end gap-2" role="timer" aria-label={`${timeLeft} secondes restantes`}>
          <Timer className="mb-2 h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
          <span className={cn('font-title text-7xl font-extrabold italic leading-none tabular-nums', isLow && 'motion-safe:animate-pulse')}>{timeLeft}</span>
          <span className="mb-1 font-title text-2xl font-extrabold">s</span>
        </p>

        <GameProgress value={(timeLeft / INITIAL_TIME) * 100} label="Temps restant" />
      </CutBlock>

      <SignFrame key={question.target.id} className="max-w-72">
        <SignMedia sign={question.target} />
      </SignFrame>

      <div className="flex flex-col gap-3">
        {question.choices.map((sign) => (
          <ChoiceButton key={sign.id} state={stateOf(sign.id)} onClick={() => handleSelect(sign.id)}>{sign.word}</ChoiceButton>
        ))}
      </div>
    </GamePage>
  );
}

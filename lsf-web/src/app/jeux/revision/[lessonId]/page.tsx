'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { lessonsApi } from '@/lib/api/lessons';
import { progressApi } from '@/lib/api/progress';
import { revisionApi } from '@/lib/api/revision';
import { accuracyPercent } from '@/lib/stars';
import { useProgressStore } from '@/store/progressStore';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { SkewButton } from '@/components/arcade/SkewButton';
import { AnswerFeedback } from '@/components/game/AnswerFeedback';
import { ChoiceButton, type ChoiceState } from '@/components/game/ChoiceButton';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { GameProgress } from '@/components/game/GameProgress';
import { SignFrame } from '@/components/game/SignFrame';
import { useCombo } from '@/components/game/useCombo';
import { SignMedia } from '@/components/signs/SignMedia';
import type { LessonDetail, RevisionSign } from '@/lib/types';

const XP_PER_CORRECT = 4;

interface Question {
  target: RevisionSign;
  choices: RevisionSign[];
  correctId: string;
}

function buildQuestion(target: RevisionSign, allSigns: RevisionSign[]): Question {
  const wrong = allSigns
    .filter((s) => s.id !== target.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const choices = [...wrong, target].sort(() => Math.random() - 0.5);
  return { target, choices, correctId: target.id };
}

// Les signes arrivent déjà triés par taux d'erreur décroissant
function generateQuestions(signs: RevisionSign[]): Question[] {
  return signs.map((sign) => buildQuestion(sign, signs));
}

function resultTitle(percent: number) {
  if (percent === 100) return "Plus d'erreurs !";
  if (percent >= 75) return 'Bien mieux !';
  if (percent >= 50) return 'Continue !';
  return 'Reviens-y demain !';
}

type Phase = 'playing' | 'result';

export default function RevisionPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const combo = useCombo();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasNoData, setHasNoData] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [xpTotalAfter, setXpTotalAfter] = useState<number | null>(null);

  const addXp = useProgressStore((s) => s.addXp);
  const attemptsRef = useRef<{ signId: string; isCorrect: boolean }[]>([]);

  useEffect(() => {
    Promise.all([
      lessonsApi.getById(lessonId),
      revisionApi.getSignsForLesson(lessonId),
    ])
      .then(([lessonData, revisionSigns]) => {
        setLesson(lessonData);
        if (revisionSigns.length < 2) {
          setHasNoData(true);
        } else {
          setQuestions(generateQuestions(revisionSigns));
        }
      })
      .catch(() => router.push('/jeux/revision'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  function handleSelect(id: string) {
    if (selectedId !== null || !questions[currentIndex]) return;
    setSelectedId(id);
    const isCorrect = id === questions[currentIndex].correctId;
    if (isCorrect) setScore((s) => s + 1);
    combo.register(isCorrect);
    attemptsRef.current.push({ signId: questions[currentIndex].target.id, isCorrect });
  }

  function handleNext() {
    if (currentIndex + 1 >= questions.length) {
      const xp = score * XP_PER_CORRECT;
      revisionApi.submitAttempts(attemptsRef.current).catch(() => {});
      if (xp > 0) {
        progressApi.awardXp(xp).then((res) => setXpTotalAfter(res.newXpTotal)).catch(() => {});
        addXp(xp);
      }
      setPhase('result');
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedId(null);
    }
  }

  const { reset: resetCombo } = combo;
  const handleRestart = useCallback(() => {
    if (!questions.length) return;
    setQuestions([...questions].sort(() => Math.random() - 0.5));
    setCurrentIndex(0);
    setScore(0);
    setPhase('playing');
    setSelectedId(null);
    setXpTotalAfter(null);
    resetCombo();
    attemptsRef.current = [];
  }, [questions, resetCombo]);

  if (isLoading) return <GameLoader label="Recherche de tes erreurs..." />;

  if (!lesson) return null;

  if (hasNoData) {
    return (
      <GamePage>
        <div className="flex flex-col items-center gap-5 py-10 text-center">
          <ArcadeTitle as="h1" size="lg">Pas encore d&apos;erreurs !</ArcadeTitle>
          <p className="max-w-md text-lg">
            Joue d&apos;abord d&apos;autres modes sur cette leçon. La révision affichera les signes sur lesquels tu t&apos;es trompé.
          </p>
          <SkewButton href="/jeux/revision">Changer de leçon</SkewButton>
        </div>
      </GamePage>
    );
  }

  if (phase === 'result') {
    const percent = accuracyPercent(score, questions.length);
    return (
      <GamePage>
        <GameEnd
          title={resultTitle(percent)}
          score={score}
          scoreSuffix={`/ ${questions.length}`}
          scoreLabel={`${percent} % de bonnes réponses`}
          xpEarned={score * XP_PER_CORRECT}
          xpTotalAfter={xpTotalAfter}
          bestCombo={combo.best}
          onReplay={handleRestart}
          continueHref="/jeux/revision"
          continueLabel="Changer de leçon"
        />
      </GamePage>
    );
  }

  const q = questions[currentIndex];
  const isAnswered = selectedId !== null;
  const pastErrors = q.target.wrongCount;

  function stateOf(id: string): ChoiceState {
    if (!isAnswered) return 'idle';
    if (id === q.correctId) return 'correct';
    return id === selectedId ? 'wrong' : 'dim';
  }

  return (
    <GamePage>
      <GameHeader
        backHref="/jeux/revision"
        title="Révision"
        color="green"
        right={<span>{currentIndex + 1} / {questions.length}</span>}
        combo={combo.multiplier}
      />

      <div className="flex flex-col gap-2">
        <div className="flex justify-between gap-3 text-sm font-bold">
          <span className="truncate">{lesson.title}</span>
          <span className="shrink-0">{pastErrors} erreur{pastErrors > 1 ? 's' : ''} passée{pastErrors > 1 ? 's' : ''}</span>
        </div>
        <GameProgress value={((currentIndex + 1) / questions.length) * 100} />
      </div>

      <SignFrame key={q.target.id} className="max-w-72">
        <SignMedia sign={q.target} />
      </SignFrame>

      <div className="flex flex-col gap-3">
        {q.choices.map((sign) => (
          <ChoiceButton key={sign.id} state={stateOf(sign.id)} onClick={() => handleSelect(sign.id)}>{sign.word}</ChoiceButton>
        ))}
      </div>

      {isAnswered && (
        <AnswerFeedback
          isCorrect={selectedId === q.correctId}
          correctAnswer={q.target.word}
          isLast={currentIndex + 1 === questions.length}
          onNext={handleNext}
        />
      )}
    </GamePage>
  );
}

'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Check, X } from 'lucide-react';
import { lessonsApi } from '@/lib/api/lessons';
import { progressApi, type CompleteLessonResponse } from '@/lib/api/progress';
import { scoresApi } from '@/lib/api/scores';
import { revisionApi } from '@/lib/api/revision';
import { completionNote, completionXp, resultTitle } from '@/lib/gameFeedback';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { cn } from '@/lib/utils';
import { useProgressStore } from '@/store/progressStore';
import { CutBlock } from '@/components/arcade/CutBlock';
import { AnswerFeedback } from '@/components/game/AnswerFeedback';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { GameProgress } from '@/components/game/GameProgress';
import { useCombo } from '@/components/game/useCombo';
import { Leaderboard } from '@/components/leaderboard/Leaderboard';
import { SignMedia } from '@/components/signs/SignMedia';
import type { LessonDetail, SignInLesson } from '@/lib/types';

interface InverseQuestion {
  targetSign: SignInLesson;
  choices: SignInLesson[];   // 4 signes dont le bon
  correctId: string;
}

function generateQuestions(signs: SignInLesson[]): InverseQuestion[] {
  const shuffled = [...signs].sort(() => Math.random() - 0.5);
  return shuffled.map((sign) => {
    const wrong = signs
      .filter((s) => s.id !== sign.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const choices = [...wrong, sign].sort(() => Math.random() - 0.5);
    return { targetSign: sign, choices, correctId: sign.id };
  });
}

type Phase = 'playing' | 'result';

export default function InversePage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const refreshProgress = useProgressStore(s => s.fetch);
  const combo = useCombo();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [questions, setQuestions] = useState<InverseQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [completion, setCompletion] = useState<CompleteLessonResponse | null>(null);
  const attemptsRef = useRef<{ signId: string; isCorrect: boolean }[]>([]);

  useEffect(() => {
    lessonsApi.getById(lessonId)
      .then((data) => {
        setLesson(data);
        setQuestions(generateQuestions(data.signs));
      })
      .catch(() => router.push('/jeux/inverse'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  function handleSelect(id: string) {
    if (selectedId !== null) return;
    setSelectedId(id);
    const isCorrect = id === questions[currentIndex].correctId;
    if (isCorrect) setScore((s) => s + 1);
    combo.register(isCorrect);
    attemptsRef.current.push({ signId: questions[currentIndex].targetSign.id, isCorrect });
  }

  function handleNext() {
    if (currentIndex + 1 >= questions.length) {
      const finalScore = score;
      const pct = Math.round((finalScore / questions.length) * 100);
      progressApi.completeLesson(lessonId, finalScore, questions.length)
        .then((res) => { setCompletion(res); refreshProgress(); })
        .catch(() => {});
      scoresApi.submit('inverse', lessonId, pct, { correctCount: finalScore, wrongCount: questions.length - finalScore }).catch(() => {});
      revisionApi.submitAttempts(attemptsRef.current).catch(() => {});
      setPhase('result');
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedId(null);
    }
  }

  function handleRestart() {
    if (!lesson) return;
    setQuestions(generateQuestions(lesson.signs));
    setCurrentIndex(0);
    setScore(0);
    setPhase('playing');
    setSelectedId(null);
    setCompletion(null);
    combo.reset();
    attemptsRef.current = [];
  }

  if (isLoading) return <GameLoader label="Prépare-toi..." />;

  if (!lesson) return null;

  if (phase === 'result') {
    const percent = accuracyPercent(score, questions.length);
    return (
      <GamePage>
        <GameEnd
          title={resultTitle(percent)}
          score={score}
          scoreSuffix={`/ ${questions.length}`}
          scoreLabel={`${percent} % de bonnes réponses`}
          stars={starsForPercent(percent)}
          xpEarned={completionXp(completion)}
          xpTotalAfter={completion?.newXpTotal}
          bestCombo={combo.best}
          onReplay={handleRestart}
          continueHref={`/lessons/${lessonId}`}
          extra={
            <>
              {completionNote(completion) && <p className="font-bold">{completionNote(completion)}</p>}
              <div className="w-full max-w-sm">
                <Leaderboard game="inverse" lessonId={lessonId} unit="%" />
              </div>
            </>
          }
        />
      </GamePage>
    );
  }

  const q = questions[currentIndex];
  const isAnswered = selectedId !== null;

  return (
    <GamePage>
      <GameHeader
        backHref="/jeux/inverse"
        title="Mode inversé"
        color="magenta"
        right={<span>{currentIndex + 1} / {questions.length}</span>}
        combo={combo.multiplier}
      />
      <GameProgress value={((currentIndex + 1) / questions.length) * 100} />

      <div className="flex flex-col items-center gap-3">
        <p className="font-bold">Quel signe correspond au mot :</p>
        <CutBlock color="yellow" className="px-6 py-2 font-title text-5xl font-extrabold uppercase italic">{q.targetSign.word}</CutBlock>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {q.choices.map((sign, i) => {
          const isCorrect = sign.id === q.correctId;
          const isPicked = sign.id === selectedId;
          return (
            <button
              key={sign.id}
              onClick={() => handleSelect(sign.id)}
              disabled={isAnswered}
              aria-label={isAnswered ? undefined : `Signe ${i + 1}`}
              className={cn(
                'relative aspect-square overflow-hidden border-2 border-night/20 bg-white',
                'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-night',
                !isAnswered && 'hover:border-night',
                isAnswered && isCorrect && 'border-green outline-4 outline-green',
                isAnswered && isPicked && !isCorrect && 'answer-shake border-orange outline-4 outline-orange',
                isAnswered && !isCorrect && !isPicked && 'opacity-40',
              )}
            >
              <SignMedia sign={sign} />
              {isAnswered && (
                <span className={cn(
                  'absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 px-2 py-1 font-bold text-night',
                  isCorrect ? 'bg-green' : isPicked ? 'bg-orange' : 'bg-white',
                )}>
                  {isCorrect && <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />}
                  {isPicked && !isCorrect && <X className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />}
                  <span className="truncate">{sign.word}</span>
                  {isCorrect && <span className="sr-only">, Bonne réponse</span>}
                  {isPicked && !isCorrect && <span className="sr-only">, Mauvaise réponse</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <AnswerFeedback
          isCorrect={selectedId === q.correctId}
          correctAnswer={q.targetSign.word}
          isLast={currentIndex + 1 === questions.length}
          onNext={handleNext}
        />
      )}
    </GamePage>
  );
}

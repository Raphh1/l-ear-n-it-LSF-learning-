'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Hand } from 'lucide-react';
import { lessonsApi } from '@/lib/api/lessons';
import { progressApi, type CompleteLessonResponse } from '@/lib/api/progress';
import { scoresApi } from '@/lib/api/scores';
import { revisionApi } from '@/lib/api/revision';
import { resultTitle } from '@/lib/gameFeedback';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { useProgressStore } from '@/store/progressStore';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { GameProgress } from '@/components/game/GameProgress';
import { useCombo } from '@/components/game/useCombo';
import { QuizQuestion, type QuizQuestionData } from '@/components/quiz/QuizQuestion';
import type { LessonDetail, SignInLesson } from '@/lib/types';

function generateQuestions(signs: SignInLesson[]): QuizQuestionData[] {
  const shuffled = [...signs].sort(() => Math.random() - 0.5);
  return shuffled.map((sign) => {
    const wrongChoices = signs
      .filter((s) => s.id !== sign.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((s) => s.word);

    const choices = [...wrongChoices, sign.word].sort(() => Math.random() - 0.5);

    return { sign, choices, correctAnswer: sign.word };
  });
}

type Phase = 'playing' | 'result';

export default function QuizPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const refreshProgress = useProgressStore(s => s.fetch);
  const combo = useCombo();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [questions, setQuestions] = useState<QuizQuestionData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [completion, setCompletion] = useState<CompleteLessonResponse | null>(null);
  const attemptsRef = useRef<{ signId: string; isCorrect: boolean }[]>([]);

  useEffect(() => {
    lessonsApi.getById(lessonId)
      .then((data) => {
        setLesson(data);
        setQuestions(generateQuestions(data.signs));
      })
      .catch(() => router.push('/modules'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  function handleAnswer(isCorrect: boolean) {
    if (isCorrect) setScore((s) => s + 1);
    combo.register(isCorrect);
    attemptsRef.current.push({ signId: questions[currentIndex].sign.id, isCorrect });
  }

  function handleNext() {
    if (currentIndex + 1 >= questions.length) {
      const finalScore = score;
      const pct = Math.round((finalScore / questions.length) * 100);
      progressApi.completeLesson(lessonId, finalScore, questions.length)
        .then((res) => { setCompletion(res); refreshProgress(); })
        .catch(() => {});
      scoresApi.submit('quiz', lessonId, pct, { correctCount: finalScore, wrongCount: questions.length - finalScore }).catch(() => {});
      revisionApi.submitAttempts(attemptsRef.current).catch(() => {});
      setPhase('result');
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }

  const { reset: resetCombo } = combo;
  const handleRestart = useCallback(() => {
    if (!lesson) return;
    setQuestions(generateQuestions(lesson.signs));
    setCurrentIndex(0);
    setScore(0);
    setPhase('playing');
    setCompletion(null);
    resetCombo();
    attemptsRef.current = [];
  }, [lesson, resetCombo]);

  if (isLoading) return <GameLoader label="Préparation du quiz..." />;

  if (!lesson) return null;

  if (lesson.signs.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <p className="font-title text-2xl font-extrabold uppercase italic">Pas assez de signes pour lancer un quiz.</p>
        <SkewButton href={`/lessons/${lessonId}`}>Retour à la leçon</SkewButton>
      </div>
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
          stars={starsForPercent(percent)}
          xpEarned={completion?.xpEarned ?? Math.round((score / questions.length) * lesson.xpReward)}
          xpTotalAfter={completion?.newXpTotal}
          bestCombo={combo.best}
          onReplay={handleRestart}
          continueHref={`/lessons/${lessonId}`}
          extra={completion?.isFirstCompletion && <p className="font-bold">Première réussite de cette leçon : XP enregistrés !</p>}
        />
      </GamePage>
    );
  }

  return (
    <GamePage>
      <GameHeader
        backHref={`/lessons/${lessonId}`}
        title="Quiz"
        right={<span>{currentIndex + 1} / {questions.length}</span>}
        combo={combo.multiplier}
      />
      <GameProgress value={((currentIndex + 1) / questions.length) * 100} />

      {currentIndex === 0 && (
        <CutBlock color="yellow" className="flex items-start gap-3 px-4 py-3">
          <Hand className="mt-0.5 h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Conseil :</strong> reproduis les signes avec tes mains pendant que tu joues. C&apos;est le meilleur moyen de les mémoriser.
          </p>
        </CutBlock>
      )}

      <QuizQuestion
        key={currentIndex}
        question={questions[currentIndex]}
        isLast={currentIndex + 1 === questions.length}
        onAnswer={handleAnswer}
        onNext={handleNext}
      />
    </GamePage>
  );
}

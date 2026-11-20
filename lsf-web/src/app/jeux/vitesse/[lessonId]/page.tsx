'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Timer, Zap } from 'lucide-react';
import { lessonsApi } from '@/lib/api/lessons';
import { progressApi, type CompleteLessonResponse } from '@/lib/api/progress';
import { scoresApi, countAnswers } from '@/lib/api/scores';
import { revisionApi } from '@/lib/api/revision';
import { completionNote, completionXp, resultTitle } from '@/lib/gameFeedback';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { useProgressStore } from '@/store/progressStore';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { AnswerFeedback } from '@/components/game/AnswerFeedback';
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

interface VitesseQuestion {
  sign: SignInLesson;
  choices: string[];
  correctAnswer: string;
}

function generateQuestions(signs: SignInLesson[]): VitesseQuestion[] {
  const shuffled = [...signs].sort(() => Math.random() - 0.5);
  return shuffled.map((sign) => {
    const wrong = signs
      .filter((s) => s.id !== sign.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((s) => s.word);
    const choices = [...wrong, sign.word].sort(() => Math.random() - 0.5);
    return { sign, choices, correctAnswer: sign.word };
  });
}

function calcPoints(ms: number, isCorrect: boolean): number {
  if (!isCorrect) return 0;
  if (ms < 3000) return 3;
  if (ms < 6000) return 2;
  if (ms < 10000) return 1;
  return 0;
}

type Phase = 'playing' | 'result';

function useStopwatch() {
  const [ms, setMs] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  function start() {
    ref.current = setInterval(() => setMs((v) => v + 100), 100);
  }
  function stop() {
    if (ref.current) clearInterval(ref.current);
  }
  function reset() {
    if (ref.current) clearInterval(ref.current);
    setMs(0);
  }

  useEffect(() => () => { if (ref.current) clearInterval(ref.current); }, []);

  return { ms, start, stop, reset };
}

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export default function VitessePage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const refreshProgress = useProgressStore(s => s.fetch);
  const combo = useCombo();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [questions, setQuestions] = useState<VitesseQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  // score : points avec combo (score de la partie) ; baseScore : sans combo, pour les XP de la leçon
  const [score, setScore] = useState(0);
  const [baseScore, setBaseScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [completion, setCompletion] = useState<CompleteLessonResponse | null>(null);
  const attemptsRef = useRef<{ signId: string; isCorrect: boolean }[]>([]);

  const total = useStopwatch();
  const question = useStopwatch();
  const questionStartRef = useRef(0);

  useEffect(() => {
    lessonsApi.getById(lessonId)
      .then((data) => {
        setLesson(data);
        setQuestions(generateQuestions(data.signs));
      })
      .catch(() => router.push('/jeux/vitesse'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  // Démarre les chronomètres quand le jeu commence
  useEffect(() => {
    if (!isLoading && phase === 'playing' && questions.length > 0) {
      total.start();
      question.start();
      questionStartRef.current = Date.now();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, questions.length]);

  function handleSelect(choice: string) {
    if (selectedAnswer !== null) return;
    question.stop();
    const elapsed = Date.now() - questionStartRef.current;
    const isCorrect = choice === questions[currentIndex].correctAnswer;
    const multiplier = combo.register(isCorrect);
    const pts = calcPoints(elapsed, isCorrect);
    setScore((s) => s + pts * multiplier);
    setBaseScore((s) => s + pts);
    setSelectedAnswer(choice);
    attemptsRef.current.push({ signId: questions[currentIndex].sign.id, isCorrect });
  }

  function handleNext() {
    if (currentIndex + 1 >= questions.length) {
      total.stop();
      progressApi.completeLesson(lessonId, baseScore, questions.length * 3)
        .then((res) => { setCompletion(res); refreshProgress(); })
        .catch(() => {});
      scoresApi.submit('vitesse', lessonId, score, countAnswers(attemptsRef.current)).catch(() => {});
      revisionApi.submitAttempts(attemptsRef.current).catch(() => {});
      setPhase('result');
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
      question.reset();
      question.start();
      questionStartRef.current = Date.now();
    }
  }

  function handleRestart() {
    if (!lesson) return;
    setQuestions(generateQuestions(lesson.signs));
    setCurrentIndex(0);
    setScore(0);
    setBaseScore(0);
    setPhase('playing');
    setSelectedAnswer(null);
    setCompletion(null);
    combo.reset();
    total.reset();
    question.reset();
    attemptsRef.current = [];
    setTimeout(() => {
      total.start();
      question.start();
      questionStartRef.current = Date.now();
    }, 50);
  }

  if (isLoading) return <GameLoader label="Prépare-toi..." />;

  if (!lesson) return null;

  if (phase === 'result') {
    const { correctCount } = countAnswers(attemptsRef.current);
    const percent = accuracyPercent(correctCount, questions.length);
    return (
      <GamePage>
        <GameEnd
          title={resultTitle(percent)}
          score={score}
          scoreSuffix="points"
          scoreLabel={`${correctCount} bonnes réponses sur ${questions.length} en ${formatTime(total.ms)}`}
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
                <Leaderboard game="vitesse" lessonId={lessonId} unit="points" />
              </div>
            </>
          }
        />
      </GamePage>
    );
  }

  const q = questions[currentIndex];
  const isAnswered = selectedAnswer !== null;

  function stateOf(choice: string): ChoiceState {
    if (!isAnswered) return 'idle';
    if (choice === q.correctAnswer) return 'correct';
    return choice === selectedAnswer ? 'wrong' : 'dim';
  }

  return (
    <GamePage>
      <GameHeader
        backHref="/jeux/vitesse"
        title="Vitesse"
        color="blue"
        right={<span className="flex items-center gap-1"><Timer className="h-5 w-5" aria-hidden="true" /> {formatTime(total.ms)}</span>}
        combo={combo.multiplier}
      />

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm font-bold">
          <span>Question {currentIndex + 1} / {questions.length}</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1"><Zap className="h-4 w-4" aria-hidden="true" /> {(question.ms / 1000).toFixed(1)} s</span>
            <span className="font-title text-xl font-extrabold">{score} points</span>
          </span>
        </div>
        <GameProgress value={((currentIndex + 1) / questions.length) * 100} />
      </div>

      <SignFrame>
        <SignMedia sign={q.sign} />
      </SignFrame>

      <ArcadeTitle as="h2" size="md" className="text-center">Quel est ce signe ?</ArcadeTitle>

      <div className="grid grid-cols-2 gap-3">
        {q.choices.map((choice) => (
          <ChoiceButton key={choice} state={stateOf(choice)} onClick={() => handleSelect(choice)}>{choice}</ChoiceButton>
        ))}
      </div>

      {isAnswered && (
        <AnswerFeedback
          isCorrect={selectedAnswer === q.correctAnswer}
          correctAnswer={q.correctAnswer}
          isLast={currentIndex + 1 === questions.length}
          onNext={handleNext}
        />
      )}
    </GamePage>
  );
}

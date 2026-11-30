'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight, Check, RefreshCw, X } from 'lucide-react';
import { phrasesApi } from '@/lib/api/phrases';
import { scoresApi } from '@/lib/api/scores';
import { progressApi, type CompleteLessonResponse } from '@/lib/api/progress';
import { completionNote, completionXp, resultTitle } from '@/lib/gameFeedback';
import { checkOrder, RULE_HINTS, type OrderCheck, type OrderRule } from '@/lib/lsfOrder';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { cn } from '@/lib/utils';
import { useProgressStore } from '@/store/progressStore';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';
import { surfaceClass } from '@/components/arcade/palette';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GameProgress } from '@/components/game/GameProgress';
import type { PhraseLesson, Phrase, SignInPhrase } from '@/lib/types';

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

type Phase = 'playing' | 'result';
// exact = ordre de la leçon ; valid = autre ordre possible en LSF ; wrong = règle non respectée
type AnswerState = 'idle' | OrderCheck['status'];

const answerSurface = { idle: 'bg-white border-dashed', exact: surfaceClass.green, valid: surfaceClass.yellow, wrong: surfaceClass.orange };

// Tuile d'un signe : vignette + mot, comme une pièce à poser
function SignTile({ sign, size = 'md' }: { sign: SignInPhrase; size?: 'sm' | 'md' }) {
  const box = size === 'md' ? 'h-16 w-16' : 'h-14 w-14';
  const src = sign.thumbnailUrl ?? sign.gifUrl;
  return (
    <span className="flex flex-col items-center gap-1 border-2 border-night bg-white p-1.5 text-night">
      <span className={`${box} overflow-hidden bg-white`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            data-gif={sign.gifUrl ?? undefined}
            data-thumb={sign.thumbnailUrl ?? undefined}
            alt=""
            className="h-full w-full object-cover"
            onMouseEnter={(e) => { const g = e.currentTarget.dataset.gif; if (g) e.currentTarget.src = g; }}
            onMouseLeave={(e) => { const t = e.currentTarget.dataset.thumb; if (t) e.currentTarget.src = t; }}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-title text-xl font-extrabold uppercase">{sign.word[0]}</span>
        )}
      </span>
      <span className="font-title text-sm font-extrabold uppercase italic">{sign.word}</span>
    </span>
  );
}

// Recréé à chaque phrase (key) : l'état repart de zéro sans effet de réinitialisation
function PhraseExercise({ phrase, onResult }: { phrase: Phrase; onResult: (status: OrderCheck['status']) => void }) {
  const [pool, setPool] = useState<SignInPhrase[]>(() => shuffle(phrase.signs));
  const [built, setBuilt] = useState<SignInPhrase[]>([]);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [broken, setBroken] = useState<OrderRule[]>([]);

  function pickSign(sign: SignInPhrase) {
    if (answerState !== 'idle') return;
    setPool((p) => p.filter((s) => s.id !== sign.id));
    setBuilt((b) => [...b, sign]);
  }

  function removeSign(sign: SignInPhrase) {
    if (answerState !== 'idle') return;
    setBuilt((b) => b.filter((s) => s.id !== sign.id));
    setPool((p) => [...p, sign]);
  }

  function checkAnswer() {
    const result = checkOrder(built, phrase.signs);
    setAnswerState(result.status);
    setBroken(result.broken);
    // Ordre exact : on enchaîne. Sinon on laisse le temps de lire l'explication.
    if (result.status === 'exact') setTimeout(() => onResult('exact'), 900);
  }

  function reset() {
    setPool(shuffle(phrase.signs));
    setBuilt([]);
    setAnswerState('idle');
  }

  const indicativeOrder = phrase.signs.map((s) => s.word.toUpperCase()).join(' → ');
  const canCheck = built.length === phrase.signs.length && answerState === 'idle';

  return (
    <div className="flex flex-col gap-6">
      <CutBlock color="white" className="flex flex-col gap-2 px-6 py-5">
        <p className="text-sm font-bold uppercase tracking-widest">En français</p>
        <p className="font-title text-3xl font-extrabold italic leading-tight">« {phrase.textFr} »</p>
        <p className="text-night/75">
          Construis cette phrase en LSF. Plusieurs ordres sont souvent possibles : on vérifie surtout que le temps
          est en début de phrase et la question à la fin.
        </p>
      </CutBlock>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold uppercase tracking-widest">Ta phrase en LSF</p>
        <div className={cn('flex min-h-28 flex-wrap items-center gap-3 border-2 border-night p-4', answerSurface[answerState], answerState === 'wrong' && 'answer-shake')}>
          {built.length === 0 ? (
            <p className="font-bold text-night/60">Clique sur les signes ci-dessous pour les poser ici…</p>
          ) : (
            built.map((sign, i) => (
              <button key={`${sign.id}-${i}`} onClick={() => removeSign(sign)} aria-label={`Retirer ${sign.word}`} className="transition-transform hover:-translate-y-1 motion-reduce:transition-none">
                <SignTile sign={sign} size="sm" />
              </button>
            ))
          )}
        </div>
        <div role="status">
          {answerState === 'exact' && (
            <p className="flex items-center gap-1.5 font-title text-xl font-extrabold uppercase italic">
              <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" /> Parfait !
            </p>
          )}
          {answerState === 'valid' && (
            <div className="flex flex-col gap-1">
              <p className="flex items-center gap-1.5 font-title text-xl font-extrabold uppercase italic">
                <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" /> Ordre possible en LSF !
              </p>
              <p className="font-bold">L&apos;ordre proposé par la leçon : {indicativeOrder}</p>
            </div>
          )}
          {answerState === 'wrong' && (
            <div className="flex flex-col gap-1">
              <p className="flex items-center gap-1.5 font-title text-xl font-extrabold uppercase italic">
                <X className="h-6 w-6" strokeWidth={3} aria-hidden="true" /> Pas tout à fait…
              </p>
              {broken.map((rule) => <p key={rule} className="font-bold">{RULE_HINTS[rule]}</p>)}
              <p className="font-bold">Ordre proposé : {indicativeOrder}</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-bold uppercase tracking-widest">Signes disponibles</p>
        <div className="flex min-h-24 flex-wrap gap-3">
          {pool.map((sign) => (
            <button
              key={sign.id}
              onClick={() => pickSign(sign)}
              disabled={answerState !== 'idle'}
              aria-label={`Poser ${sign.word}`}
              className="transition-transform hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
            >
              <SignTile sign={sign} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        {answerState === 'valid' || answerState === 'wrong' ? (
          <SkewButton onClick={() => onResult(answerState)}>
            Suivante <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </SkewButton>
        ) : (
          <>
            <SkewButton onClick={reset} disabled={answerState !== 'idle'} className="bg-white text-night">
              <RefreshCw className="h-5 w-5" aria-hidden="true" /> Recommencer
            </SkewButton>
            <SkewButton onClick={checkAnswer} disabled={!canCheck}>Vérifier</SkewButton>
          </>
        )}
      </div>
    </div>
  );
}

export default function ConstructeurPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const refreshProgress = useProgressStore(s => s.fetch);

  const [lesson, setLesson] = useState<PhraseLesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);      // réponses acceptées (exactes + ordres possibles)
  const [perfect, setPerfect] = useState(0);  // dont ordre exact de la leçon
  const [phase, setPhase] = useState<Phase>('playing');
  const [completion, setCompletion] = useState<CompleteLessonResponse | null>(null);

  useEffect(() => {
    phrasesApi.getByLesson(lessonId)
      .then(setLesson)
      .catch(() => router.push('/jeux'))
      .finally(() => setIsLoading(false));
  }, [lessonId, router]);

  function handleResult(status: OrderCheck['status']) {
    const correct = status !== 'wrong';
    if (correct) setScore((s) => s + 1);
    if (status === 'exact') setPerfect((p) => p + 1);
    if (!lesson) return;

    if (currentIndex + 1 >= lesson.phrases.length) {
      const finalScore = correct ? score + 1 : score;
      const pct = Math.round((finalScore / lesson.phrases.length) * 100);
      progressApi.completeLesson(lessonId, finalScore, lesson.phrases.length)
        .then((res) => { setCompletion(res); refreshProgress(); })
        .catch(() => {});
      scoresApi.submit('constructeur', lessonId, pct, { correctCount: finalScore, wrongCount: lesson.phrases.length - finalScore }).catch(() => {});
      setPhase('result');
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }

  function handleRestart() {
    setCurrentIndex(0);
    setScore(0);
    setPerfect(0);
    setPhase('playing');
    setCompletion(null);
  }

  if (isLoading) return <GameLoader label="Préparation des phrases..." />;

  if (!lesson) return null;

  const total = lesson.phrases.length;

  if (phase === 'result') {
    const percent = accuracyPercent(score, total);
    const otherOrders = score - perfect;
    return (
      <div className="px-4 py-8 md:px-6 md:py-10">
        <div className="mx-auto max-w-xl">
          <GameEnd
            title={resultTitle(percent)}
            score={score}
            scoreSuffix={`/ ${total}`}
            scoreLabel={`${perfect} dans l'ordre de la leçon${otherOrders > 0 ? `, ${otherOrders} dans un autre ordre possible` : ''}`}
            stars={starsForPercent(percent)}
            xpEarned={completionXp(completion)}
            xpTotalAfter={completion?.newXpTotal}
            onReplay={handleRestart}
            continueHref={`/lecon-phrases/${lessonId}`}
            extra={completionNote(completion) && <p className="font-bold">{completionNote(completion)}</p>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 md:px-6 md:py-10">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <GameHeader backHref="/jeux/constructeur" title="Constructeur" color="blue" right={<span>{currentIndex + 1} / {total}</span>} />
        <GameProgress value={((currentIndex + 1) / total) * 100} />
        <PhraseExercise key={currentIndex} phrase={lesson.phrases[currentIndex]} onResult={handleResult} />
      </div>
    </div>
  );
}

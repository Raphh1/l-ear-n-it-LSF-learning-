'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { bossApi, type Boss, type BossResult } from '@/lib/api/boss';
import { countAnswers } from '@/lib/api/scores';
import { revisionApi } from '@/lib/api/revision';
import { bossOutcome } from '@/lib/boss';
import { useProgressStore } from '@/store/progressStore';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';
import { AnswerFeedback } from '@/components/game/AnswerFeedback';
import { ChoiceButton, type ChoiceState } from '@/components/game/ChoiceButton';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { GameProgress } from '@/components/game/GameProgress';
import { Lives } from '@/components/game/Lives';
import { SignFrame } from '@/components/game/SignFrame';
import { useCombo } from '@/components/game/useCombo';
import { SignMedia } from '@/components/signs/SignMedia';
import type { SignInLesson } from '@/lib/types';

const MAX_ERRORS = 3;

interface Question {
  sign: SignInLesson;
  choices: string[];
}

function generateQuestions(signs: SignInLesson[]): Question[] {
  return [...signs].sort(() => Math.random() - 0.5).map(sign => {
    const wrong = signs.filter(s => s.id !== sign.id).sort(() => Math.random() - 0.5).slice(0, 3).map(s => s.word);
    return { sign, choices: [...wrong, sign.word].sort(() => Math.random() - 0.5) };
  });
}

export default function BossPage() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const router = useRouter();
  const refreshProgress = useProgressStore(s => s.fetch);
  const combo = useCombo();
  const moduleHref = `/modules/${moduleId}`;

  const [boss, setBoss] = useState<Boss | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<BossResult | null>(null);
  const attemptsRef = useRef<{ signId: string; isCorrect: boolean }[]>([]);

  useEffect(() => {
    bossApi.get(Number(moduleId))
      .then(data => {
        setBoss(data);
        setQuestions(generateQuestions(data.signs));
      })
      .catch(() => router.push(moduleHref))
      .finally(() => setIsLoading(false));
  }, [moduleId, moduleHref, router]);

  const outcome = bossOutcome(correct, wrong, questions.length, MAX_ERRORS);

  function handleSelect(choice: string) {
    if (selected !== null) return;
    const q = questions[index];
    const isCorrect = choice === q.sign.word;
    setSelected(choice);
    combo.register(isCorrect);
    attemptsRef.current.push({ signId: q.sign.id, isCorrect });
    if (isCorrect) setCorrect(c => c + 1);
    else setWrong(w => w + 1);
  }

  function handleNext() {
    if (outcome === 'playing') {
      setIndex(i => i + 1);
      setSelected(null);
      return;
    }
    setFinished(true);
    revisionApi.submitAttempts(attemptsRef.current).catch(() => {});
    if (outcome === 'won') {
      bossApi.complete(Number(moduleId), countAnswers(attemptsRef.current))
        .then(res => {
          setResult(res);
          if (res.firstVictory) refreshProgress();
        })
        .catch(() => {});
    }
  }

  function handleRestart() {
    if (!boss) return;
    setQuestions(generateQuestions(boss.signs));
    setIndex(0);
    setSelected(null);
    setCorrect(0);
    setWrong(0);
    setFinished(false);
    setResult(null);
    combo.reset();
    attemptsRef.current = [];
  }

  if (isLoading) return <GameLoader label="Le boss arrive..." />;

  if (!boss) return null;

  if (!boss.isUnlocked || boss.signs.length === 0) {
    return (
      <GamePage>
        <div className="flex flex-col items-center gap-5 py-10 text-center">
          <ArcadeTitle as="h1" size="lg">{boss.signs.length === 0 ? "Ce boss n'a pas encore de signes" : 'Boss verrouillé'}</ArcadeTitle>
          {boss.signs.length > 0 && (
            <p className="max-w-md text-lg">Gagne au moins 1 étoile sur chaque leçon de « {boss.moduleTitle} » pour l&apos;affronter.</p>
          )}
          <SkewButton href={moduleHref}>Retour au module</SkewButton>
        </div>
      </GamePage>
    );
  }

  const total = questions.length;

  if (finished) {
    const won = outcome === 'won';
    return (
      <GamePage>
        <GameEnd
          title={won ? 'Boss vaincu !' : 'Le boss a gagné'}
          score={correct}
          scoreSuffix={`/ ${total}`}
          scoreLabel={won ? `${wrong} erreur${wrong > 1 ? 's' : ''} sur ${MAX_ERRORS} permises` : `${MAX_ERRORS} erreurs : retente ta chance !`}
          xpEarned={result?.xpEarned ?? 0}
          xpTotalAfter={result?.newXpTotal}
          bestCombo={combo.best}
          onReplay={handleRestart}
          continueHref={moduleHref}
          continueLabel="Retour au module"
          extra={won && result && (
            result.firstVictory ? (
              <CutBlock color="magenta" className="flex flex-col px-6 py-3">
                <span className="font-title text-2xl font-extrabold uppercase italic">Badge débloqué</span>
                <span className="font-bold">Tombeur de boss</span>
              </CutBlock>
            ) : (
              <p className="font-bold">Tu avais déjà battu ce boss : pas de nouveau bonus.</p>
            )
          )}
        />
      </GamePage>
    );
  }

  const q = questions[index];
  const isAnswered = selected !== null;

  function stateOf(choice: string): ChoiceState {
    if (!isAnswered) return 'idle';
    if (choice === q.sign.word) return 'correct';
    return choice === selected ? 'wrong' : 'dim';
  }

  return (
    <GamePage>
      <GameHeader backHref={moduleHref} title="Boss" color="magenta" right={<Lives left={MAX_ERRORS - wrong} max={MAX_ERRORS} />} combo={combo.multiplier} />

      <div className="flex flex-col gap-2">
        <div className="flex justify-between gap-3 text-sm font-bold">
          <span className="truncate">{boss.moduleTitle}</span>
          <span className="shrink-0">{index + 1} / {total}</span>
        </div>
        <GameProgress value={((index + 1) / total) * 100} />
      </div>

      <SignFrame key={q.sign.id}>
        <SignMedia sign={q.sign} />
      </SignFrame>

      <ArcadeTitle as="h2" size="md" className="text-center">Quel est ce signe ?</ArcadeTitle>

      <div className="grid grid-cols-2 gap-3">
        {q.choices.map(choice => (
          <ChoiceButton key={choice} state={stateOf(choice)} onClick={() => handleSelect(choice)}>{choice}</ChoiceButton>
        ))}
      </div>

      {isAnswered && (
        <AnswerFeedback
          isCorrect={selected === q.sign.word}
          correctAnswer={q.sign.word}
          isLast={outcome !== 'playing'}
          onNext={handleNext}
        />
      )}
    </GamePage>
  );
}

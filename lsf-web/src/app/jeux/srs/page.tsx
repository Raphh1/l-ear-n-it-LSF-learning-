'use client';

import { useEffect, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { revisionApi, type SignAttempt } from '@/lib/api/revision';
import { progressApi } from '@/lib/api/progress';
import { accuracyPercent } from '@/lib/stars';
import { useProgressStore } from '@/store/progressStore';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { SkewButton } from '@/components/arcade/SkewButton';
import { GameEnd } from '@/components/game/GameEnd';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { GameProgress } from '@/components/game/GameProgress';
import { SignFrame } from '@/components/game/SignFrame';
import { useCombo } from '@/components/game/useCombo';
import { SignMedia } from '@/components/signs/SignMedia';
import type { RevisionSign } from '@/lib/types';

type Phase = 'loading' | 'empty' | 'question' | 'result';

export default function SrsPage() {
  const refreshProgress = useProgressStore(s => s.fetch);
  const combo = useCombo();
  const [signs, setSigns] = useState<RevisionSign[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [attempts, setAttempts] = useState<SignAttempt[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const [xpTotalAfter, setXpTotalAfter] = useState<number | null>(null);

  useEffect(() => {
    revisionApi.getDueSigns()
      .then((data) => {
        setSigns(data);
        setPhase(data.length === 0 ? 'empty' : 'question');
      })
      .catch(() => setPhase('empty'));
  }, []);

  const current = signs[index];

  async function answer(isCorrect: boolean) {
    if (!current) return;
    const newAttempts = [...attempts, { signId: current.id, isCorrect }];
    const newCorrect = correctCount + (isCorrect ? 1 : 0);
    combo.register(isCorrect);
    setCorrectCount(newCorrect);
    setAttempts(newAttempts);

    if (index + 1 >= signs.length) {
      setPhase('result');
      await revisionApi.submitAttempts(newAttempts).catch(() => {});
      if (newCorrect > 0) {
        const res = await progressApi.awardXp(newCorrect).catch(() => null);
        if (res) {
          setXpTotalAfter(res.newXpTotal);
          refreshProgress();
        }
      }
    } else {
      setIndex((i) => i + 1);
      setRevealed(false);
    }
  }

  function handleRestart() {
    setIndex(0);
    setCorrectCount(0);
    setAttempts([]);
    setRevealed(false);
    setXpTotalAfter(null);
    combo.reset();
    setPhase('question');
  }

  if (phase === 'loading') return <GameLoader label="Préparation de la révision..." />;

  if (phase === 'empty') {
    return (
      <GamePage>
        <div className="flex flex-col items-center gap-5 py-10 text-center">
          <ArcadeTitle as="h1" size="lg">Rien à réviser aujourd&apos;hui</ArcadeTitle>
          <p className="max-w-md text-lg">Tous tes signes sont à jour. Reviens demain ou joue pour en apprendre de nouveaux !</p>
          <SkewButton href="/jeux">Retour aux jeux</SkewButton>
        </div>
      </GamePage>
    );
  }

  if (phase === 'result') {
    const total = signs.length;
    return (
      <GamePage>
        <GameEnd
          title="Révision terminée !"
          score={correctCount}
          scoreSuffix={`/ ${total}`}
          scoreLabel={`${accuracyPercent(correctCount, total)} % des signes maîtrisés`}
          xpEarned={correctCount}
          xpTotalAfter={xpTotalAfter}
          bestCombo={combo.best}
          onReplay={handleRestart}
          continueHref="/jeux"
          continueLabel="Retour aux jeux"
        />
      </GamePage>
    );
  }

  return (
    <GamePage>
      <GameHeader backHref="/jeux" title="Révision SRS" color="green" right={<span>{index + 1} / {signs.length}</span>} combo={combo.multiplier} />
      <GameProgress value={(index / signs.length) * 100} />

      <SignFrame key={current?.id}>
        <SignMedia sign={current} />
      </SignFrame>

      {revealed ? (
        <div className="flex flex-col items-center gap-5 text-center">
          <div>
            <ArcadeTitle as="h2" size="lg">{current?.word}</ArcadeTitle>
            {current?.nextReviewAt && (
              <p className="mt-1 text-sm font-bold">
                Intervalle actuel : {current.srsInterval} jour{current.srsInterval > 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <SkewButton onClick={() => answer(false)} className="bg-orange text-night">
              <X className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> À revoir
            </SkewButton>
            <SkewButton onClick={() => answer(true)} className="bg-green text-night">
              <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> Je savais
            </SkewButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <SkewButton onClick={() => setRevealed(true)}>
            <Eye className="h-5 w-5" aria-hidden="true" /> Révéler
          </SkewButton>
          <p className="font-bold">Observe le signe, puis révèle le mot et évalue-toi honnêtement.</p>
        </div>
      )}
    </GamePage>
  );
}

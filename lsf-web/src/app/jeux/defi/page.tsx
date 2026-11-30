'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Share2 } from 'lucide-react';
import { dailyApi, type DailyChallenge, type SubmitDailyResponse } from '@/lib/api/daily';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';
import { surfaceClass } from '@/components/arcade/palette';
import { ChoiceButton, type ChoiceState } from '@/components/game/ChoiceButton';
import { GameLoader } from '@/components/game/GameLoader';
import { GamePage } from '@/components/game/GamePage';
import { SignFrame } from '@/components/game/SignFrame';
import { SignMedia } from '@/components/signs/SignMedia';
import { cn } from '@/lib/utils';

type Phase = 'playing' | 'result';

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function buildShareText(isCorrect: boolean, date: string) {
  const result = isCorrect ? 'réussi' : 'raté';
  const dateLabel = new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return `Défi LSF du ${dateLabel} : ${result}\nJoue sur L'ear'n it !`;
}

export default function DefiPage() {
  const { user } = useAuthStore();
  const addXp = useProgressStore((s) => s.addXp);

  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [phase, setPhase] = useState<Phase>('playing');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitDailyResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    dailyApi.getToday()
      .then((data) => {
        setChallenge(data);
        if (data.alreadyPlayed) {
          setPhase('result');
          // Reconstruit le résultat depuis les données du challenge
          setResult({
            isCorrect: data.wasCorrect ?? false,
            correctWord: data.sign.word,
            xpEarned: 0,
            newXpTotal: 0,
          });
        }
      })
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleSelect(choice: string) {
    if (selectedChoice !== null || !challenge || phase === 'result') return;
    setSelectedChoice(choice);

    if (!user) {
      // Visiteur non connecté — affiche juste le résultat local sans soumettre
      const isCorrect = choice === challenge.sign.word;
      setResult({ isCorrect, correctWord: challenge.sign.word, xpEarned: 0, newXpTotal: 0 });
      setTimeout(() => setPhase('result'), 600);
      return;
    }

    try {
      const res = await dailyApi.submit(choice);
      setResult(res);
      if (res.xpEarned > 0) addXp(res.xpEarned);
    } catch {
      // Déjà joué (conflict 409) ou erreur réseau
      const isCorrect = choice === challenge.sign.word;
      setResult({ isCorrect, correctWord: challenge.sign.word, xpEarned: 0, newXpTotal: 0 });
    }

    setTimeout(() => setPhase('result'), 600);
  }

  async function handleShare() {
    if (!challenge || !result) return;
    const text = buildShareText(result.isCorrect, challenge.date);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback silencieux
    }
  }

  if (isLoading) return <GameLoader label="Chargement du défi..." />;

  if (loadError || !challenge) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <p className="font-title text-2xl font-extrabold uppercase italic">
          {loadError ? 'Impossible de charger le défi. Vérifie ta connexion.' : 'Aucun défi disponible pour le moment.'}
        </p>
        {loadError && <SkewButton onClick={() => window.location.reload()}>Réessayer</SkewButton>}
      </div>
    );
  }

  const isAnswered = selectedChoice !== null || phase === 'result';
  const wasCorrect = result?.isCorrect ?? false;

  function stateOf(choice: string): ChoiceState {
    if (!isAnswered) return 'idle';
    if (choice === challenge!.sign.word) return 'correct';
    return choice === selectedChoice ? 'wrong' : 'dim';
  }

  return (
    <GamePage>
      <div className="flex items-center justify-between gap-4">
        <ArcadeBackLink href="/jeux">Jeux</ArcadeBackLink>
        <div className="flex flex-col items-end gap-1">
          <CutBlock as="span" color="yellow" cut="sm" className="px-3 py-0.5 font-title text-lg font-extrabold uppercase italic">Défi du jour</CutBlock>
          <span className="text-sm font-bold first-letter:uppercase">{formatDate(challenge.date)}</span>
        </div>
      </div>

      {challenge.alreadyPlayed && (
        <p className="flex items-center gap-2 bg-chalk px-4 py-3 font-bold">
          <Lock className="h-5 w-5 shrink-0" aria-hidden="true" /> Tu as déjà joué aujourd&apos;hui. Reviens demain !
        </p>
      )}

      <SignFrame className="max-w-xs">
        <SignMedia sign={challenge.sign} />
      </SignFrame>

      <ArcadeTitle as="h1" size="md" className="text-center">Quel est ce signe ?</ArcadeTitle>

      <div className="flex flex-col gap-3">
        {challenge.choices.map((choice) => (
          <ChoiceButton key={choice} state={stateOf(choice)} onClick={() => handleSelect(choice)}>{choice}</ChoiceButton>
        ))}
      </div>

      {phase === 'result' && result && (
        <div role="status" className={cn('flex flex-col items-center gap-4 p-6 text-center', surfaceClass[wasCorrect ? 'green' : 'orange'])}>
          <p className="font-title text-2xl font-extrabold uppercase italic">
            {wasCorrect ? 'Bonne réponse !' : `C'était : ${result.correctWord}`}
          </p>

          {result.xpEarned > 0 && <p className="font-title text-2xl font-extrabold italic">+{result.xpEarned} XP</p>}

          {!user && (
            <p className="font-bold">
              <Link href="/login" className="underline decoration-2 underline-offset-4">Connecte-toi</Link> pour sauvegarder tes XP.
            </p>
          )}

          <SkewButton onClick={handleShare}>
            <Share2 className="h-5 w-5" aria-hidden="true" /> {copied ? 'Copié !' : 'Partager mon résultat'}
          </SkewButton>

          <p className="text-sm font-bold">Prochain défi demain à minuit.</p>
        </div>
      )}
    </GamePage>
  );
}

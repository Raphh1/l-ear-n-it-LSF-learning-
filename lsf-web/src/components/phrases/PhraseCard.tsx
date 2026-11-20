'use client';

import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CutBlock } from '@/components/arcade/CutBlock';
import type { ArcadeColor } from '@/components/arcade/palette';
import { SignFrame } from '@/components/game/SignFrame';
import { SignMedia } from '@/components/signs/SignMedia';
import type { Phrase } from '@/lib/types';

const GLOSS_COLORS: ArcadeColor[] = ['yellow', 'chalk', 'orange', 'green'];

// Recréée à chaque phrase (key) : la lecture repart du premier signe
export function PhraseCard({ phrase }: { phrase: Phrase }) {
  const [activeSignIndex, setActiveSignIndex] = useState(0);

  function playNextSign() {
    setTimeout(() => setActiveSignIndex((prev) => (prev + 1) % phrase.signs.length), 400);
  }

  // Les signes sans vidéo n'émettent pas de fin de lecture : on avance après 2,5 s
  useEffect(() => {
    if (phrase.signs[activeSignIndex]?.videoUrl) return;
    const timer = setTimeout(() => setActiveSignIndex((prev) => (prev + 1) % phrase.signs.length), 2500);
    return () => clearTimeout(timer);
  }, [activeSignIndex, phrase.signs]);

  return (
    <div className="flex flex-col gap-7">
      <CutBlock color="chalk" className="px-6 py-5">
        <p className="mb-2 text-sm font-bold uppercase tracking-widest">En français</p>
        <p className="font-title text-3xl font-extrabold italic leading-tight">« {phrase.textFr} »</p>
      </CutBlock>

      <CutBlock color="blue" className="px-6 py-5">
        <p className="mb-4 text-sm font-bold uppercase tracking-widest">Ordre indicatif en LSF</p>
        <div className="flex flex-wrap gap-2">
          {phrase.textLsf.split(/\s+/).filter(Boolean).map((word, i) => (
            <CutBlock key={`${word}-${i}`} as="span" color={GLOSS_COLORS[i % GLOSS_COLORS.length]} cut="sm" className="px-3 py-1 font-title text-xl font-extrabold uppercase italic">
              {word}
            </CutBlock>
          ))}
        </div>
        <p className="mt-4">
          Une proposition parmi d&apos;autres : en LSF, l&apos;ordre est souple. Le temps se place au début et la question à la fin, mais l&apos;expression du visage, l&apos;espace et la direction des signes portent aussi le sens.
        </p>
      </CutBlock>

      {phrase.videoUrl && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold uppercase tracking-widest">Phrase complète</p>
          <SignFrame>
            <SignMedia sign={{ id: phrase.id, word: phrase.textFr, videoUrl: phrase.videoUrl, gifUrl: null, thumbnailUrl: null }} />
          </SignFrame>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest">
          <Layers className="h-4 w-4" aria-hidden="true" /> Les signes de la phrase
        </p>
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {phrase.signs.map((sign, i) => {
            const isActive = i === activeSignIndex;
            return (
              <li key={sign.id} className="flex flex-col gap-2" aria-current={isActive ? 'step' : undefined}>
                <div className={cn('relative overflow-hidden border-2', isActive ? 'border-night' : 'border-night/20')}>
                  <SignMedia sign={sign} isPlaying={isActive} loop={false} onEnded={isActive ? playNextSign : undefined} />
                  <CutBlock as="span" color={isActive ? 'yellow' : 'chalk'} cut="sm" className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center font-title text-sm font-extrabold">
                    {i + 1}
                  </CutBlock>
                </div>
                <span className={cn('text-center font-title text-lg font-extrabold uppercase italic', !isActive && 'text-night/60')}>
                  {sign.word}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

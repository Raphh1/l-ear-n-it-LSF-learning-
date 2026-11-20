'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Hand } from 'lucide-react';
import type { SignInLesson } from '@/lib/types';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { AnswerFeedback } from '@/components/game/AnswerFeedback';
import { ChoiceButton, type ChoiceState } from '@/components/game/ChoiceButton';
import { SignFrame } from '@/components/game/SignFrame';

export interface QuizQuestionData {
  sign: SignInLesson;
  choices: string[];
  correctAnswer: string;
}

interface Props {
  question: QuizQuestionData;
  isLast: boolean;
  onAnswer: (isCorrect: boolean) => void;
  onNext: () => void;
}

export function QuizQuestion({ question, isLast, onAnswer, onNext }: Props) {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const isAnswered = selectedAnswer !== null;
  const { sign } = question;

  function handleSelect(choice: string) {
    if (isAnswered) return;
    setSelectedAnswer(choice);
    onAnswer(choice === question.correctAnswer);
  }

  function stateOf(choice: string): ChoiceState {
    if (!isAnswered) return 'idle';
    if (choice === question.correctAnswer) return 'correct';
    return choice === selectedAnswer ? 'wrong' : 'dim';
  }

  return (
    <div className="flex flex-col gap-6">
      <SignFrame>
        {sign.videoUrl ? (
          <video key={sign.id} src={sign.videoUrl} autoPlay loop muted playsInline className="w-full bg-white" />
        ) : sign.gifUrl ? (
          <div className="relative aspect-square">
            <Image src={sign.gifUrl} alt="signe" fill className="object-contain" unoptimized />
          </div>
        ) : sign.thumbnailUrl ? (
          <div className="relative aspect-square overflow-hidden bg-white">
            <Image src={sign.thumbnailUrl} alt="signe" fill className="object-contain p-2" />
            {/* Cache la lettre en bas de l'image */}
            <div className="absolute bottom-0 left-0 right-0 h-[34.5%] bg-white" />
          </div>
        ) : (
          <div className="flex aspect-square items-center justify-center bg-white">
            <Hand className="h-20 w-20 text-night/25" aria-hidden="true" />
          </div>
        )}
      </SignFrame>

      <ArcadeTitle as="h2" size="md" className="text-center">Quel est ce signe ?</ArcadeTitle>

      <div className="grid grid-cols-2 gap-3">
        {question.choices.map(choice => (
          <ChoiceButton key={choice} state={stateOf(choice)} onClick={() => handleSelect(choice)}>{choice}</ChoiceButton>
        ))}
      </div>

      {isAnswered && (
        <AnswerFeedback
          isCorrect={selectedAnswer === question.correctAnswer}
          correctAnswer={question.correctAnswer}
          isLast={isLast}
          onNext={onNext}
        />
      )}
    </div>
  );
}

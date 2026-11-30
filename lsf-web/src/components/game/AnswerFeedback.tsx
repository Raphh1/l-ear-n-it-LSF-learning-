import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SkewButton } from '@/components/arcade/SkewButton';
import { surfaceClass } from '@/components/arcade/palette';

interface Props {
  isCorrect: boolean;
  correctAnswer: string;
  isLast: boolean;
  onNext: () => void;
}

export function AnswerFeedback({ isCorrect, correctAnswer, isLast, onNext }: Props) {
  return (
    <div role="status" className={cn('flex flex-col items-center gap-4 p-5 sm:flex-row sm:justify-between', surfaceClass[isCorrect ? 'green' : 'orange'])}>
      <p className="font-title text-xl font-extrabold uppercase italic">
        {isCorrect ? 'Bonne réponse !' : `La bonne réponse était : ${correctAnswer}`}
      </p>
      <SkewButton onClick={onNext}>
        {isLast ? 'Voir les résultats' : 'Suivante'} <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </SkewButton>
    </div>
  );
}

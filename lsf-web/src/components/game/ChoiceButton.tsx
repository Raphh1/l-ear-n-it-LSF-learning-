import type { ButtonHTMLAttributes } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ChoiceState = 'idle' | 'correct' | 'wrong' | 'dim';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  state: ChoiceState;
}

// La bonne réponse se remplit de vert en biais, la mauvaise tremble.
// L'icône et le texte lu portent l'information, pas seulement la couleur.
export function ChoiceButton({ state, children, className, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || state !== 'idle'}
      className={cn(
        'relative flex min-h-14 items-center justify-center overflow-hidden bg-white px-4 py-3 text-center text-lg font-bold text-night',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-night',
        state === 'idle' && 'hover:bg-night hover:text-white',
        state === 'wrong' && 'answer-shake bg-orange',
        state === 'dim' && 'opacity-40',
        className,
      )}
    >
      {state === 'correct' && <span aria-hidden="true" className="answer-fill absolute inset-0 bg-green" />}
      <span className="relative flex items-center justify-center gap-2">
        {state === 'correct' && <Check className="h-5 w-5 shrink-0" strokeWidth={3} aria-hidden="true" />}
        {state === 'wrong' && <X className="h-5 w-5 shrink-0" strokeWidth={3} aria-hidden="true" />}
        {children}
        {state === 'correct' && <span className="sr-only">, Bonne réponse</span>}
        {state === 'wrong' && <span className="sr-only">, Mauvaise réponse</span>}
      </span>
    </button>
  );
}

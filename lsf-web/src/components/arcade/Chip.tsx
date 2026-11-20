import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  active: boolean;
}

// Filtre à bascule : noir quand il est actif, annoncé par aria-pressed
export function Chip({ active, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'whitespace-nowrap px-3 py-1 text-sm font-bold',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-night',
        active ? 'bg-night text-white' : 'bg-white text-night hover:bg-night/10',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

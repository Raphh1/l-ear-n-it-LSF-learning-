import type { InputHTMLAttributes } from 'react';
import { ArcadeInput } from './ArcadeInput';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

export function ArcadeField({ id, label, error, ...input }: Props) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-title text-base font-extrabold uppercase italic">{label}</label>
      <ArcadeInput
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={error ? 'border-orange' : undefined}
        {...input}
      />
      {error && <p id={errorId} role="alert" className="text-sm font-bold">{error}</p>}
    </div>
  );
}

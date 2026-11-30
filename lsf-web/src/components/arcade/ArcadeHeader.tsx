import type { ReactNode } from 'react';
import { ArcadeTitle } from './ArcadeTitle';
import { CutBlock } from './CutBlock';
import type { ArcadeColor } from './palette';

interface Props {
  kicker?: string;
  kickerColor?: ArcadeColor;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}

export function ArcadeHeader({ kicker, kickerColor = 'yellow', title, children, actions }: Props) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex max-w-3xl flex-col gap-3">
        {kicker && (
          <CutBlock as="span" color={kickerColor} cut="sm" className="w-fit px-2.5 py-0.5 font-title text-sm font-extrabold uppercase italic">
            {kicker}
          </CutBlock>
        )}
        <ArcadeTitle as="h1" size="xl">{title}</ArcadeTitle>
        {children && <div className="text-lg leading-relaxed text-night/75">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

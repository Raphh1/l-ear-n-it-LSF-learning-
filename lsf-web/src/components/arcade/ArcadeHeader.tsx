import type { ReactNode } from 'react';
import { ArcadeTitle } from './ArcadeTitle';
import { CutBlock } from './CutBlock';
import { Watermark } from './Watermark';
import type { ArcadeColor } from './palette';

interface Props {
  kicker?: string;
  kickerColor?: ArcadeColor;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  watermark?: string;
}

export function ArcadeHeader({ kicker, kickerColor = 'yellow', title, children, actions, watermark }: Props) {
  return (
    <header className="relative flex flex-wrap items-end justify-between gap-6">
      {watermark && (
        <Watermark className="-right-6 -top-10 text-[9rem] md:-top-16 md:text-[16rem]">{watermark}</Watermark>
      )}
      <div className="relative flex max-w-3xl flex-col gap-3">
        {kicker && (
          <CutBlock as="span" color={kickerColor} cut="sm" className="w-fit px-2.5 py-0.5 font-title text-sm font-extrabold uppercase italic">
            {kicker}
          </CutBlock>
        )}
        <ArcadeTitle as="h1" size="xl">{title}</ArcadeTitle>
        {children && <div className="text-lg leading-relaxed text-night/75">{children}</div>}
      </div>
      {actions && <div className="relative flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

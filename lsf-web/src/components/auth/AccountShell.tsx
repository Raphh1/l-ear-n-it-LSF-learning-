import type { ReactNode } from 'react';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import type { ArcadeColor } from '@/components/arcade/palette';

interface Props {
  kicker?: string;
  kickerColor?: ArcadeColor;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}

// Cadre des pages de compte hors connexion (mot de passe oublié, réinitialisation)
export function AccountShell({ kicker, kickerColor = 'yellow', title, intro, children }: Props) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <CutBlock color="white" cut="lg" className="flex w-full max-w-md flex-col gap-5 p-8">
        {kicker && (
          <CutBlock as="span" color={kickerColor} cut="sm" className="w-fit px-2.5 py-0.5 font-title text-sm font-extrabold uppercase italic">
            {kicker}
          </CutBlock>
        )}
        <div className="flex flex-col gap-2">
          <ArcadeTitle as="h1" size="lg">{title}</ArcadeTitle>
          {intro && <p className="text-night/75">{intro}</p>}
        </div>
        {children}
      </CutBlock>
    </div>
  );
}

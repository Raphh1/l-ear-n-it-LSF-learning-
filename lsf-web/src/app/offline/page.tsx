import { WifiOff } from 'lucide-react';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';

export default function OfflinePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <CutBlock color="yellow" className="flex h-24 w-24 items-center justify-center">
        <WifiOff className="h-12 w-12" strokeWidth={2.5} aria-hidden="true" />
      </CutBlock>
      <div className="flex flex-col gap-3">
        <ArcadeTitle as="h1" size="xl">Tu es hors ligne</ArcadeTitle>
        <p className="max-w-sm text-lg text-night/80">
          Vérifie ta connexion internet. Les pages déjà visitées restent accessibles.
        </p>
      </div>
      <SkewButton href="/">Retour à l&apos;accueil</SkewButton>
    </div>
  );
}

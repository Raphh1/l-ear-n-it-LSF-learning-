import Link from 'next/link';
import { Lock, Skull } from 'lucide-react';
import type { ModuleProgress } from '@/lib/types';
import { cn } from '@/lib/utils';
import { insetFocus, slantRight, surfaceClass } from '@/components/arcade/palette';

interface Props {
  progress: ModuleProgress | null | undefined;
  isVisitor: boolean;
  href?: string;
}

function status({ progress, isVisitor, href }: Props) {
  if (isVisitor) return { text: 'Connecte-toi pour le débloquer', locked: true };
  if (!progress?.bossUnlocked) return { text: "Toutes les leçons à 1 étoile pour l'ouvrir", locked: true };
  if (progress.bossWon) return { text: 'Boss vaincu', locked: false };
  return { text: href ? 'Prêt à jouer' : 'Bientôt disponible', locked: false };
}

// Sans href (page du boss pas encore disponible), la ligne reste affichée mais pas cliquable
export function BossRow(props: Props) {
  const { text, locked } = status(props);

  const content = (
    <>
      <Skull className="h-9 w-9 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-title text-2xl font-extrabold uppercase italic leading-none">Boss</span>
        <span className="text-sm font-bold">20 signes du module au plus, 3 vies</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-right text-sm font-bold">
        {locked && <Lock className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />}
        {text}
      </span>
    </>
  );

  const rowClass = cn('flex items-center gap-4 py-4 pl-4 pr-8', slantRight, insetFocus, surfaceClass.magenta);

  if (props.href && !locked) {
    return <Link href={props.href} className={rowClass}>{content}</Link>;
  }
  return <div aria-disabled={locked || undefined} className={rowClass}>{content}</div>;
}

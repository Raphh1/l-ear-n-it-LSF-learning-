import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CutBlock } from './CutBlock';
import { textLink, type ArcadeColor } from './palette';

interface Props {
  color: ArcadeColor;
  kicker: string;
  title: string;
  children?: ReactNode;
  href?: string;
  action?: string;
  className?: string;
}

export function InfoTile({ color, kicker, title, children, href, action, className }: Props) {
  const id = `tile-${kicker.replace(/\W+/g, '-').toLowerCase()}`;

  return (
    <CutBlock as="section" color={color} aria-labelledby={id} className={cn('flex flex-col gap-3 p-5', className)}>
      <h2 id={id} className="text-xs font-bold uppercase tracking-wide">{kicker}</h2>
      <p className="font-title text-4xl font-extrabold uppercase italic leading-none">{title}</p>
      {children}
      {href && action && (
        <Link href={href} className={cn(textLink, 'mt-auto self-start pt-1')}>
          {action} <span aria-hidden="true">→</span>
        </Link>
      )}
    </CutBlock>
  );
}

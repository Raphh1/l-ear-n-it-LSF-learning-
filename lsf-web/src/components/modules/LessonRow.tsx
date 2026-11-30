import Link from 'next/link';
import { Lock } from 'lucide-react';
import type { LessonSummary } from '@/lib/types';
import { cn } from '@/lib/utils';
import { CutBlock } from '@/components/arcade/CutBlock';
import { Stars } from '@/components/arcade/Stars';
import { insetFocus, slantRight } from '@/components/arcade/palette';

export function LessonRow({ lesson, number }: { lesson: LessonSummary; number: number }) {
  const isPhrases = lesson.lessonType === 'phrases';
  const locked = lesson.progress?.isUnlocked === false;
  const count = isPhrases
    ? `${lesson.phraseCount} phrase${lesson.phraseCount > 1 ? 's' : ''}`
    : `${lesson.signCount} signe${lesson.signCount > 1 ? 's' : ''}`;

  const content = (
    <>
      <CutBlock as="span" color={isPhrases ? 'blue' : 'yellow'} cut="sm" className="flex h-11 w-11 shrink-0 items-center justify-center font-title text-xl font-extrabold">
        {number}
      </CutBlock>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-title text-xl font-extrabold uppercase italic leading-tight">{lesson.title}</span>
        <span className="text-sm font-bold text-night/70">{isPhrases ? `Phrases · ${count}` : count}</span>
      </span>
      {locked ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold">
          <Lock className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" /> Verrouillée
        </span>
      ) : (
        lesson.progress && <Stars count={lesson.progress.stars} />
      )}
    </>
  );

  const rowClass = cn('flex items-center gap-4 bg-chalk py-3 pl-4 pr-8', slantRight, insetFocus);

  if (locked) {
    return <div aria-disabled="true" className={cn(rowClass, 'opacity-60')}>{content}</div>;
  }

  return (
    <Link
      href={isPhrases ? `/lecon-phrases/${lesson.id}` : `/lessons/${lesson.id}`}
      className={cn(rowClass, 'transition-transform duration-150 hover:translate-x-1 motion-reduce:transition-none motion-reduce:hover:translate-x-0')}
    >
      {content}
    </Link>
  );
}

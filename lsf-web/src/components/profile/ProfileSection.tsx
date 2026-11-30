import type { ReactNode } from 'react';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';

export function ProfileSection({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-night pb-2">
        <ArcadeTitle as="h2" size="lg">{title}</ArcadeTitle>
        {aside && <span className="font-bold">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

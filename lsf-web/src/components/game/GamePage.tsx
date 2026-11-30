import type { ReactNode } from 'react';

export function GamePage({ children }: { children: ReactNode }) {
  return (
    <div className="px-4 py-8 md:px-6 md:py-10">
      <div className="mx-auto flex max-w-xl flex-col gap-6">{children}</div>
    </div>
  );
}

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

export function ArcadeBackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1.5 font-title text-base font-extrabold uppercase italic hover:underline hover:decoration-2 hover:underline-offset-4"
    >
      <ArrowLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> {children}
    </Link>
  );
}

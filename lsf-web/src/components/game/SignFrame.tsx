import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function SignFrame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-sm border-2 border-night bg-white', className)}>{children}</div>;
}

import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { surfaceClass } from './palette';

const tones = {
  error: { surface: surfaceClass.orange, icon: AlertTriangle, role: 'alert' },
  success: { surface: surfaceClass.green, icon: CheckCircle2, role: 'status' },
  info: { surface: surfaceClass.chalk, icon: Info, role: 'status' },
} as const;

export function FormMessage({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  const { surface, icon: Icon, role } = tones[tone];

  return (
    <div role={role} className={cn('flex items-start gap-2 px-4 py-3 font-bold', surface)}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </div>
  );
}

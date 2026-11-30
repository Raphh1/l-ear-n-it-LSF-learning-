import type { Multiplier } from '@/lib/combo';
import { CutBlock } from '@/components/arcade/CutBlock';

export function ComboBadge({ multiplier }: { multiplier: Multiplier }) {
  if (multiplier === 1) return null;

  return (
    <CutBlock as="span" role="status" color="magenta" cut="sm" className="px-2.5 py-0.5 font-title text-base font-extrabold uppercase italic">
      Combo ×{multiplier}
    </CutBlock>
  );
}

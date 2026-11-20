import { Heart } from 'lucide-react';

export function Lives({ left, max = 3 }: { left: number; max?: number }) {
  return (
    <span role="img" aria-label={`${left} ${left > 1 ? 'vies' : 'vie'} sur ${max}`} className="inline-flex gap-1">
      {Array.from({ length: max }, (_, i) => (
        <Heart
          key={i}
          aria-hidden="true"
          strokeWidth={2.5}
          className={`h-6 w-6 ${i < left ? 'fill-magenta stroke-night' : 'fill-transparent stroke-night/25'}`}
        />
      ))}
    </span>
  );
}

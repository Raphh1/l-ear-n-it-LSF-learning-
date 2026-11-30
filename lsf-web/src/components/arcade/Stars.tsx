import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6' };

export function starsLabel(count: number) {
  return `${count} ${count > 1 ? 'étoiles' : 'étoile'} sur 3`;
}

// Contour noir : une étoile jaune seule ne contraste pas assez avec le fond blanc
export function Stars({ count, size = 'md' }: { count: number; size?: keyof typeof sizes }) {
  const label = starsLabel(count);

  return (
    <span role="img" aria-label={label} className="inline-flex shrink-0 gap-0.5">
      {[0, 1, 2].map(i => (
        <Star
          key={i}
          aria-hidden="true"
          data-filled={i < count}
          strokeWidth={2.5}
          className={cn(sizes[size], i < count ? 'fill-yellow stroke-night' : 'fill-transparent stroke-night/25')}
        />
      ))}
    </span>
  );
}

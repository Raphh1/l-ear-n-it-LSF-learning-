'use client';

import { Star } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { starsLabel } from '@/components/arcade/Stars';

// Les étoiles gagnées tombent une à une ; sans animation, elles sont posées d'emblée
export function FallingStars({ count }: { count: number }) {
  const reduced = useReducedMotion();

  return (
    <span role="img" aria-label={starsLabel(count)} className="inline-flex gap-2">
      {[0, 1, 2].map(i => {
        const earned = i < count;
        return (
          <motion.span
            key={i}
            aria-hidden="true"
            initial={earned && !reduced ? { y: -48, opacity: 0, rotate: -40 } : false}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ delay: 0.5 + i * 0.25, duration: 0.35, ease: [0.7, 0, 0.3, 1] }}
          >
            <Star className={`h-12 w-12 ${earned ? 'fill-yellow stroke-night' : 'fill-transparent stroke-night/25'}`} strokeWidth={2.5} />
          </motion.span>
        );
      })}
    </span>
  );
}

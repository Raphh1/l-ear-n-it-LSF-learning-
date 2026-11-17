'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Passe à true après le premier montage côté client. Jamais modifiée pendant le rendu :
// le serveur garde l'état du module d'une requête à l'autre.
let hasMounted = false;

const band = 'absolute -top-[10%] -bottom-[10%] -left-[30%] w-[160%]';
const transition = { duration: 0.45, ease: [0.7, 0, 0.3, 1] as const };

// L'App Router n'anime pas la page qui part : on joue la seconde moitié du volet,
// la nouvelle page monte couverte puis se découvre. Rien au premier affichage.
export function PageWipe() {
  const reduced = useReducedMotion();
  const [play] = useState(() => hasMounted);
  const [done, setDone] = useState(false);

  useEffect(() => {
    hasMounted = true;
  }, []);

  if (!play || done || reduced) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      <motion.div
        className={`${band} bg-orange`}
        style={{ skewX: -18 }}
        initial={{ x: '0%' }}
        animate={{ x: '140%' }}
        transition={{ ...transition, delay: 0.08 }}
        onAnimationComplete={() => setDone(true)}
      />
      <motion.div
        className={`${band} bg-night`}
        style={{ skewX: -18 }}
        initial={{ x: '0%' }}
        animate={{ x: '140%' }}
        transition={transition}
      />
    </div>
  );
}

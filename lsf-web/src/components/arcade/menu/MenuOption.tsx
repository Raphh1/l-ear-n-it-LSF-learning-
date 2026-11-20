import Link from 'next/link';
import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { insetFocus, slantRight, surfaceClass } from '../palette';
import type { MenuItem } from './types';

interface Props {
  item: MenuItem;
  selected: boolean;
  onSelect: () => void;
}

// Sur téléphone, chaque option est une bande pleine largeur à sa couleur ;
// à partir de md, seule l'option sélectionnée prend sa couleur et s'allonge
export const MenuOption = forwardRef<HTMLAnchorElement, Props>(function MenuOption({ item, selected, onSelect }, ref) {
  return (
    <Link
      ref={ref}
      href={item.href}
      aria-current={selected ? 'true' : undefined}
      onMouseEnter={onSelect}
      onFocus={onSelect}
      className={cn(
        'block w-full py-3 pl-5 pr-8', slantRight, insetFocus,
        'transition-[width] duration-200 ease-[cubic-bezier(.7,0,.3,1)] motion-reduce:transition-none',
        surfaceClass[item.color],
        selected ? 'md:w-[96%]' : 'md:w-[78%] md:bg-chalk md:text-night',
        selected && item.color === 'night' && 'md:text-yellow focus-visible:outline-yellow',
      )}
    >
      <span className="block font-title text-2xl font-extrabold uppercase italic leading-none md:text-3xl">{item.label}</span>
      <span className="mt-1 block text-xs font-bold opacity-80">{item.subtitle}</span>
    </Link>
  );
});

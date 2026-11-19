'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { MenuOption } from './MenuOption';
import { MenuPreview } from './MenuPreview';
import type { MenuItem } from './types';

export function MainMenu({ items }: { items: MenuItem[] }) {
  const [selected, setSelected] = useState(0);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const current = items[Math.min(selected, items.length - 1)];

  function handleKeyDown(e: KeyboardEvent) {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(items.length - 1, selected + step));
    linkRefs.current[next]?.focus();
  }

  if (!current) return null;

  // Sur téléphone, l'aperçu passe au-dessus et la première option n'est plus répétée en bande
  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-6">
      <nav aria-label="Menu principal" className="order-2 md:order-1 md:w-[46%]" onKeyDown={handleKeyDown}>
        <ul className="flex flex-col gap-2">
          {items.map((item, i) => (
            <li key={item.id} className={i === 0 ? 'hidden md:block' : undefined}>
              <MenuOption
                ref={el => { linkRefs.current[i] = el; }}
                item={item}
                selected={i === selected}
                onSelect={() => setSelected(i)}
              />
            </li>
          ))}
        </ul>
      </nav>

      <div className="order-1 flex-1 md:order-2">
        <MenuPreview item={current} />
      </div>
    </div>
  );
}

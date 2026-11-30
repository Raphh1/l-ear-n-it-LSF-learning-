import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { insetFocus } from '@/components/arcade/palette';
import { MenuOption } from '@/components/arcade/menu/MenuOption';
import { ModeCard } from '@/components/games/ModeCard';
import { findMode } from '@/lib/games';

// clip-path coupe tout ce qui dépasse du bloc : le contour de focus doit être tracé à l'intérieur
describe('focus on clipped blocks', () => {
  it('draws the menu option outline inside the block', () => {
    const item = {
      id: 'jouer', label: 'Jouer', subtitle: '9 modes', href: '/jeux', color: 'blue' as const,
      preview: { kicker: '', title: '', letter: 'J', stats: [], action: 'Jouer' },
    };
    render(<MenuOption item={item} selected={false} onSelect={() => {}} />);
    expect(screen.getByRole('link').className).toContain(insetFocus);
  });

  it('draws the mode card outline inside the card, in yellow on night', () => {
    render(<ModeCard mode={findMode('memoire')!} number={6} href="/jeux/memoire" record={null} />);
    const card = screen.getByRole('link');
    expect(card.className).toContain('focus-visible:outline-offset-[-6px]');
    expect(card.className).toContain('focus-visible:outline-yellow');
    expect(card.className).not.toContain('focus-visible:outline-night');
  });
});

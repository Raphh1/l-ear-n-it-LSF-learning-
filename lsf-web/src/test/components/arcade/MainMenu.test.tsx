import { describe, it, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MainMenu } from '@/components/arcade/menu/MainMenu';
import type { MenuItem } from '@/components/arcade/menu/types';

const item = (id: string, label: string, href: string): MenuItem => ({
  id, label, subtitle: `Sous-titre ${label}`, href, color: 'orange',
  preview: { kicker: label, title: `Titre ${label}`, letter: label[0], stats: [{ label: 'Chiffre', value: '3' }], action: 'Jouer' },
});

const items = [item('continuer', 'Continuer', '/lessons/l1'), item('jouer', 'Jouer', '/jeux'), item('defi', 'Défi du jour', '/jeux/defi')];

const menu = () => within(screen.getByRole('navigation', { name: 'Menu principal' }));
const preview = () => within(screen.getByRole('region', { name: 'Aperçu' }));

describe('MainMenu', () => {
  it('renders each option as a link with its subtitle', () => {
    render(<MainMenu items={items} />);
    const links = menu().getAllByRole('link');
    expect(links.map(l => l.getAttribute('href'))).toEqual(['/lessons/l1', '/jeux', '/jeux/defi']);
    expect(menu().getByText('Sous-titre Jouer')).toBeInTheDocument();
  });

  it('previews the first option at start', () => {
    render(<MainMenu items={items} />);
    expect(preview().getByText('Titre Continuer')).toBeInTheDocument();
    expect(menu().getAllByRole('link')[0]).toHaveAttribute('aria-current', 'true');
  });

  it('previews the hovered or focused option', () => {
    render(<MainMenu items={items} />);
    fireEvent.mouseEnter(menu().getAllByRole('link')[1]);
    expect(preview().getByText('Titre Jouer')).toBeInTheDocument();

    fireEvent.focus(menu().getAllByRole('link')[2]);
    expect(preview().getByText('Titre Défi du jour')).toBeInTheDocument();
    expect(menu().getAllByRole('link')[2]).toHaveAttribute('aria-current', 'true');
  });

  it('moves with arrow keys and stays on the last option', async () => {
    render(<MainMenu items={items} />);
    const links = menu().getAllByRole('link');
    links[1].focus();

    await userEvent.keyboard('{ArrowUp}');
    expect(links[0]).toHaveFocus();

    links[2].focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(links[2]).toHaveFocus();
    expect(preview().getByText('Titre Défi du jour')).toBeInTheDocument();
  });

  it('links the preview action to the selected option', () => {
    render(<MainMenu items={items} />);
    fireEvent.mouseEnter(menu().getAllByRole('link')[1]);
    expect(preview().getByRole('link', { name: 'Jouer' })).toHaveAttribute('href', '/jeux');
  });
});

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Animations réduites : l'état final est rendu tout de suite
vi.mock('framer-motion', async importOriginal => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}));

import { GameEnd } from '@/components/game/GameEnd';

const base = { title: 'Très bien !', score: 8, scoreSuffix: '/ 10', onReplay: () => {}, continueHref: '/lessons/l1' };

describe('GameEnd', () => {
  it('shows the final score at once when motion is reduced', () => {
    render(<GameEnd {...base} />);
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('/ 10')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Très bien !' })).toBeInTheDocument();
  });

  it('shows the stars when the game gives some', () => {
    render(<GameEnd {...base} stars={2} />);
    expect(screen.getByRole('img', { name: '2 étoiles sur 3' })).toBeInTheDocument();
  });

  it('shows zero stars without breaking', () => {
    render(<GameEnd {...base} score={0} stars={0} />);
    expect(screen.getByRole('img', { name: '0 étoile sur 3' })).toBeInTheDocument();
    expect(screen.queryByText('Niveau supérieur')).not.toBeInTheDocument();
  });

  it('shows no stars for games without stars', () => {
    render(<GameEnd {...base} />);
    expect(screen.queryByRole('img', { name: /étoile/ })).not.toBeInTheDocument();
  });

  it('fills the XP bar without a level banner inside a level', () => {
    render(<GameEnd {...base} xpEarned={15} xpTotalAfter={95} />);
    expect(screen.getByText('+15 XP')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Expérience du niveau' })).toHaveAttribute('aria-valuenow', '95');
    expect(screen.queryByText('Niveau supérieur')).not.toBeInTheDocument();
  });

  it('announces a new level when XP crosses a threshold', () => {
    render(<GameEnd {...base} xpEarned={15} xpTotalAfter={100} />);
    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('Niveau supérieur');
    expect(banner).toHaveTextContent('Niveau 2');
  });

  it('shows the XP gain alone when the total is unknown', () => {
    const { container } = render(<GameEnd {...base} xpEarned={15} />);
    expect(screen.getByText('+15 XP')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent('NaN');
  });

  it('recalls the best combo', () => {
    const { rerender } = render(<GameEnd {...base} bestCombo={3} />);
    expect(screen.getByText('Meilleur combo ×3')).toBeInTheDocument();

    rerender(<GameEnd {...base} bestCombo={1} />);
    expect(screen.queryByText(/Meilleur combo/)).not.toBeInTheDocument();
  });

  it('offers to replay or continue', async () => {
    const onReplay = vi.fn();
    render(<GameEnd {...base} onReplay={onReplay} />);
    await userEvent.click(screen.getByRole('button', { name: /Rejouer/ }));
    expect(onReplay).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: /Continuer/ })).toHaveAttribute('href', '/lessons/l1');
  });
});

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkewButton } from '@/components/arcade/SkewButton';

describe('SkewButton', () => {
  it('renders a link when href is given', () => {
    render(<SkewButton href="/jeux">Jouer</SkewButton>);
    expect(screen.getByRole('link', { name: 'Jouer' })).toHaveAttribute('href', '/jeux');
  });

  it('renders a button that fires onClick otherwise', async () => {
    const onClick = vi.fn();
    render(<SkewButton onClick={onClick}>Rejouer</SkewButton>);
    await userEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not fire onClick when disabled', async () => {
    const onClick = vi.fn();
    render(<SkewButton onClick={onClick} disabled>Rejouer</SkewButton>);
    await userEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

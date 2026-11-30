import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NewsTicker } from '@/components/arcade/NewsTicker';

const items = ['Tu es 2e au classement', '7 signes à réviser'];

describe('NewsTicker', () => {
  it('exposes each news item once to assistive technologies', () => {
    render(<NewsTicker items={items} />);
    const region = screen.getByRole('region', { name: 'Actualités' });
    expect(region).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByText('Tu es 2e au classement')).toHaveLength(2);
  });

  it('can be paused and resumed (WCAG 2.2.2)', async () => {
    render(<NewsTicker items={items} />);
    const button = screen.getByRole('button', { name: 'Mettre le bandeau en pause' });
    const track = screen.getByTestId('ticker-track');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(track.className.split(' ')).not.toContain('[animation-play-state:paused]');

    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(track.className.split(' ')).toContain('[animation-play-state:paused]');

    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders nothing without news', () => {
    const { container } = render(<NewsTicker items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

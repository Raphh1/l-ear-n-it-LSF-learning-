import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { bossOutcome } from '@/lib/boss';
import { Lives } from '@/components/game/Lives';

describe('bossOutcome', () => {
  it('keeps playing while questions and lives remain', () => {
    expect(bossOutcome(5, 0, 10)).toBe('playing');
    expect(bossOutcome(5, 2, 10)).toBe('playing');
  });

  it('wins when every sign is answered with lives left', () => {
    expect(bossOutcome(10, 2, 12)).toBe('won');
  });

  it('loses on the third mistake', () => {
    expect(bossOutcome(9, 3, 12)).toBe('lost');
  });

  it('loses when the third mistake is the last question', () => {
    expect(bossOutcome(2, 3, 5)).toBe('lost');
  });
});

describe('Lives', () => {
  it.each([[3, '3 vies sur 3'], [2, '2 vies sur 3'], [1, '1 vie sur 3'], [0, '0 vie sur 3']])('labels %i lives', (left, label) => {
    render(createElement(Lives, { left }));
    expect(screen.getByRole('img', { name: label })).toBeInTheDocument();
  });
});

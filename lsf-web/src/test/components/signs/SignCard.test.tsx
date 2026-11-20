import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SignCard } from '@/components/signs/SignCard';
import { useAuthStore } from '@/store/authStore';
import type { SignSummary, User } from '@/lib/types';

const sign = { id: 's1', word: 'bonjour', slug: 'bonjour', difficulty: 2, categoryName: 'Salutations' } as SignSummary;

describe('SignCard', () => {
  beforeEach(() => useAuthStore.setState({ user: { id: 'u1', username: 'lea' } as User }));

  it('links to the sign page', () => {
    render(<SignCard sign={sign} />);
    expect(screen.getByRole('link', { name: 'bonjour' })).toHaveAttribute('href', '/dictionnaire/bonjour');
  });

  it('keeps the favorite button out of the link', () => {
    render(<SignCard sign={sign} />);
    const button = screen.getByRole('button', { name: 'Ajouter bonjour aux favoris' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link')).not.toContainElement(button);
  });
});

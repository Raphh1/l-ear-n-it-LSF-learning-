import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ModuleCard } from '@/components/modules/ModuleCard';
import type { Module, ModuleProgress } from '@/lib/types';

const makeModule = (progress: ModuleProgress | null): Module => ({
  id: 7, title: 'Alphabet', description: 'Les lettres', level: 1, sortOrder: 1, lessonCount: 5, hasPhraseLessons: false, hasSignLessons: true, theme: 'bases', progress,
});

describe('ModuleCard', () => {
  it('links to the module', () => {
    render(<ModuleCard module={makeModule(null)} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/modules/7');
  });

  it('shows the theme label in its banner', () => {
    render(<ModuleCard module={{ ...makeModule(null), theme: 'nature' }} />);
    expect(screen.getByText('Nature et animaux')).toBeInTheDocument();
    expect(screen.queryByText('Vocabulaire')).not.toBeInTheDocument();
  });

  it('shows no stars to visitors', () => {
    render(<ModuleCard module={makeModule(null)} />);
    expect(screen.queryByText(/étoiles/)).not.toBeInTheDocument();
  });

  it('shows earned stars to logged-in users', () => {
    render(<ModuleCard module={makeModule({ starsEarned: 4, starsMax: 15, bossUnlocked: false, bossWon: false })} />);
    expect(screen.getByText('4 / 15 étoiles')).toBeInTheDocument();
    expect(screen.queryByText('Boss prêt')).not.toBeInTheDocument();
  });

  it('announces an unlocked boss', () => {
    render(<ModuleCard module={makeModule({ starsEarned: 5, starsMax: 15, bossUnlocked: true, bossWon: false })} />);
    expect(screen.getByText('Boss prêt')).toBeInTheDocument();
  });
});

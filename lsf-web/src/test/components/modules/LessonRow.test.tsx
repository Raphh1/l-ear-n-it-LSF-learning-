import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LessonRow } from '@/components/modules/LessonRow';
import { BossRow } from '@/components/modules/BossRow';
import type { LessonProgress, LessonSummary } from '@/lib/types';

const makeLesson = (progress: LessonProgress | null, lessonType: 'signs' | 'phrases' = 'signs'): LessonSummary => ({
  id: 'l1', title: 'Lettres A à F', description: null, sortOrder: 1, xpReward: 10, signCount: 6, lessonType, phraseCount: 4, progress,
});

describe('LessonRow', () => {
  it('links an open lesson and shows its stars', () => {
    render(<LessonRow lesson={makeLesson({ stars: 2, isUnlocked: true })} number={1} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/lessons/l1');
    expect(screen.getByRole('img', { name: '2 étoiles sur 3' })).toBeInTheDocument();
  });

  it('does not link a locked lesson and says so', () => {
    const { container } = render(<LessonRow lesson={makeLesson({ stars: 0, isUnlocked: false })} number={2} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Verrouillée')).toBeInTheDocument();
    expect(container.querySelector('[aria-disabled="true"]')).not.toBeNull();
  });

  it('links phrase lessons to their own page', () => {
    render(<LessonRow lesson={makeLesson({ stars: 0, isUnlocked: true }, 'phrases')} number={1} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/lecon-phrases/l1');
  });

  it('shows neither stars nor lock to visitors', () => {
    render(<LessonRow lesson={makeLesson(null)} number={1} />);
    expect(screen.getByRole('link')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /étoile/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Verrouillée')).not.toBeInTheDocument();
  });
});

describe('BossRow', () => {
  const open = { starsEarned: 6, starsMax: 9, bossUnlocked: true, bossWon: false };
  const locked = { starsEarned: 2, starsMax: 9, bossUnlocked: false, bossWon: false };

  it('invites visitors to log in', () => {
    render(<BossRow progress={null} isVisitor />);
    expect(screen.getByText('Connecte-toi pour le débloquer')).toBeInTheDocument();
  });

  it('explains how to unlock a locked boss', () => {
    render(<BossRow progress={locked} isVisitor={false} />);
    expect(screen.getByText("Toutes les leçons à 1 étoile pour l'ouvrir")).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('says the boss is coming when it has no page yet', () => {
    render(<BossRow progress={open} isVisitor={false} />);
    expect(screen.getByText('Bientôt disponible')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('marks a beaten boss', () => {
    render(<BossRow progress={{ ...open, bossWon: true }} isVisitor={false} href="/jeux/boss/3" />);
    expect(screen.getByRole('link')).toHaveTextContent('Boss vaincu');
  });

  it('links an open boss when it has a page', () => {
    render(<BossRow progress={open} isVisitor={false} href="/jeux/boss/3" />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/jeux/boss/3');
  });
});

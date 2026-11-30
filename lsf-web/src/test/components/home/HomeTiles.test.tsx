import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { HomeTiles } from '@/components/home/HomeTiles';
import { useAuthStore } from '@/store/authStore';
import { useDashboardStore } from '@/store/dashboardStore';
import { useProgressStore } from '@/store/progressStore';

vi.mock('@/lib/api/signs', () => ({
  signsApi: { getElixVideos: () => Promise.resolve({ videos: [] }) },
}));

const daily = {
  sign: { id: 's1', word: 'merci', slug: 'merci', thumbnailUrl: null, videoUrl: null, gifUrl: 'https://example.com/merci.gif' },
  choices: ['merci', 'bonjour'],
  date: '2026-11-20',
  alreadyPlayed: false,
  wasCorrect: null,
};

const leaderboard = [
  { username: 'lina', totalScore: 312, rank: 1 },
  { username: 'kolayr', totalScore: 300, rank: 2 },
  { username: 'malo', totalScore: 281, rank: 3 },
];

beforeEach(() => {
  useDashboardStore.setState({ daily, leaderboard });
  useAuthStore.setState({ user: null });
  useProgressStore.setState({ progress: null });
});

describe('HomeTiles', () => {
  it('never gives away the word of the daily challenge', () => {
    render(<HomeTiles />);
    const tile = screen.getByRole('region', { name: 'Défi du jour' });
    expect(within(tile).queryByText(/merci/i)).toBeNull();
    expect(within(tile).queryByAltText(/merci/i)).toBeNull();
    expect(within(tile).getByRole('link', { name: /Jouer le défi/ })).toHaveAttribute('href', '/jeux/defi');
  });

  it('lists the top 3 and highlights the player', () => {
    useAuthStore.setState({ user: { id: 'u', email: 'k@example.com', username: 'kolayr', role: 'User', createdAt: '' } });
    useProgressStore.setState({ progress: { xpTotal: 47, streakDays: 3, lessonsCompleted: 1, completedLessonIds: [] } });
    render(<HomeTiles />);
    const items = within(screen.getByRole('region', { name: 'Les meilleurs joueurs' })).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveTextContent('kolayr');
    expect(items[1]).toHaveTextContent('(toi)');
  });

  it('shows the streak of a player', () => {
    useAuthStore.setState({ user: { id: 'u', email: 'k@example.com', username: 'kolayr', role: 'User', createdAt: '' } });
    useProgressStore.setState({ progress: { xpTotal: 47, streakDays: 3, lessonsCompleted: 1, completedLessonIds: [] } });
    render(<HomeTiles />);
    const tile = screen.getByRole('region', { name: 'Ta série' });
    expect(tile).toHaveTextContent('3 jours');
    expect(within(tile).getByRole('meter')).toHaveAttribute('aria-valuenow', '3');
  });

  it('invites visitors to sign up instead', () => {
    render(<HomeTiles />);
    expect(screen.queryByRole('region', { name: 'Ta série' })).toBeNull();
    expect(screen.getByRole('link', { name: /Créer mon compte/ })).toHaveAttribute('href', '/register');
  });
});

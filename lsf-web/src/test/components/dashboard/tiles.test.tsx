import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { QuestTile } from '@/components/dashboard/QuestTile';
import { ReviewTile } from '@/components/dashboard/ReviewTile';
import { useDashboardStore } from '@/store/dashboardStore';

beforeEach(() => {
  useDashboardStore.setState({ quests: null, dueCount: null });
});

describe('ReviewTile', () => {
  it('counts the signs due and links to the review', () => {
    useDashboardStore.setState({ dueCount: 7 });
    render(<ReviewTile />);
    const tile = screen.getByRole('region', { name: "À réviser aujourd'hui" });
    expect(tile).toHaveTextContent('7 signes');
    expect(within(tile).getByRole('link', { name: /Lancer la révision/ })).toHaveAttribute('href', '/jeux/srs');
  });

  it('says when there is nothing to review', () => {
    useDashboardStore.setState({ dueCount: 0 });
    render(<ReviewTile />);
    expect(screen.getByText(/Rien à revoir/)).toBeInTheDocument();
  });
});

describe('QuestTile', () => {
  it('lists each quest with its progress, done ones in words', () => {
    useDashboardStore.setState({ quests: [
      { questType: 'quiz', label: 'Joue un quiz', targetValue: 1, currentValue: 1, isCompleted: true, xpReward: 10 },
      { questType: 'lessons', label: 'Termine 2 leçons', targetValue: 2, currentValue: 1, isCompleted: false, xpReward: 20 },
    ] });
    render(<QuestTile />);
    const tile = screen.getByRole('region', { name: 'Quêtes du jour' });
    expect(tile).toHaveTextContent('1 / 2');
    const items = within(tile).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Terminée');
    expect(items[1]).toHaveTextContent('1 / 2');
  });
});

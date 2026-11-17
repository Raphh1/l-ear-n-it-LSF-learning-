import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PlayerBar } from '@/components/arcade/PlayerBar';
import { ConnectedPlayerBar } from '@/components/arcade/ConnectedPlayerBar';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';

const base = { username: 'Raphaël', xpTotal: 340, streakDays: 12 };
const user = { id: '1', email: 'a@b.c', username: 'Raphaël', role: 'User' as const, createdAt: '' };

describe('PlayerBar', () => {
  it('shows level, XP in level and streak', () => {
    render(<PlayerBar {...base} />);
    expect(screen.getByText('Niveau 4')).toBeInTheDocument();
    expect(screen.getByText('40 / 100 XP')).toBeInTheDocument();
    expect(screen.getByText('12 jours de série')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Expérience du niveau' })).toHaveAttribute('aria-valuenow', '40');
  });

  it('lights one segment per 10 % of the level', () => {
    render(<PlayerBar {...base} />);
    expect(screen.getAllByTestId('xp-segment-on')).toHaveLength(4);
    expect(screen.getAllByTestId('xp-segment-off')).toHaveLength(6);
  });

  it('starts the next level empty when XP lands on a threshold', () => {
    render(<PlayerBar {...base} xpTotal={200} />);
    expect(screen.getByText('Niveau 3')).toBeInTheDocument();
    expect(screen.getByText('0 / 100 XP')).toBeInTheDocument();
    expect(screen.queryAllByTestId('xp-segment-on')).toHaveLength(0);
  });

  it.each([[0, '0 jour de série'], [1, '1 jour de série'], [2, '2 jours de série']])(
    'pluralises a streak of %i', (days, label) => {
      render(<PlayerBar {...base} streakDays={days} />);
      expect(screen.getByText(label)).toBeInTheDocument();
    });

  it('shows points only when provided', () => {
    const { rerender } = render(<PlayerBar {...base} />);
    expect(screen.queryByText(/points/)).not.toBeInTheDocument();
    rerender(<PlayerBar {...base} points={1280} />);
    expect(screen.getByText(/1\s280 points/)).toBeInTheDocument();
  });

  it('truncates a long username', () => {
    render(<PlayerBar {...base} username={'x'.repeat(80)} />);
    expect(screen.getByText('x'.repeat(80))).toHaveClass('truncate');
  });
});

describe('ConnectedPlayerBar', () => {
  afterEach(() => {
    useAuthStore.setState({ user: null });
    useProgressStore.setState({ progress: null });
  });

  it('renders nothing while progress is not loaded', () => {
    useAuthStore.setState({ user });
    const { container } = render(<ConnectedPlayerBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the bar once user and progress are known', () => {
    useAuthStore.setState({ user });
    useProgressStore.setState({ progress: { xpTotal: 340, streakDays: 12, lessonsCompleted: 3, completedLessonIds: [] } });
    render(<ConnectedPlayerBar />);
    expect(screen.getByText('Niveau 4')).toBeInTheDocument();
  });
});

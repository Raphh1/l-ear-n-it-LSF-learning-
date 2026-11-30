import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ModeCard } from '@/components/games/ModeCard';
import { ModeCardRow } from '@/components/games/ModeCardRow';
import { GAME_MODES, findMode } from '@/lib/games';

describe('ModeCard', () => {
  it('links to the game and shows its record', () => {
    render(<ModeCard mode={findMode('quiz')!} number={3} href="/jeux/quiz" record="91 %" />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/jeux/quiz');
    expect(within(link).getByText('Quiz')).toBeInTheDocument();
    expect(within(link).getByText('Record')).toBeInTheDocument();
    expect(within(link).getByText('91 %')).toBeInTheDocument();
  });

  it('shows the tagline when there is no record', () => {
    render(<ModeCard mode={findMode('defi')!} number={1} href="/jeux/defi" record={null} />);
    expect(screen.getByText('1 signe par jour')).toBeInTheDocument();
    expect(screen.queryByText('Record')).not.toBeInTheDocument();
  });

  it('shows the difficulty as a meter', () => {
    render(<ModeCard mode={findMode('survie')!} number={7} href="/jeux/survie" record={null} />);
    expect(screen.getByRole('meter', { name: 'Difficulté' })).toHaveAttribute('aria-valuenow', '3');
  });
});

describe('ModeCardRow', () => {
  it('lists every mode in order', () => {
    render(<ModeCardRow modes={GAME_MODES} records={[]} showRecords={false} />);
    expect(screen.getAllByRole('link').map(l => l.getAttribute('href'))).toEqual(GAME_MODES.map(m => `/jeux/${m.slug}`));
  });

  it('says when a game was never played', () => {
    render(<ModeCardRow modes={GAME_MODES} records={[{ gameType: 'vitesse', best: 22 }]} showRecords />);
    const quiz = within(screen.getByRole('link', { name: /Quiz/ }));
    expect(quiz.getByText('Pas encore joué')).toBeInTheDocument();
    expect(within(screen.getByRole('link', { name: /Vitesse/ })).getByText('22 points')).toBeInTheDocument();
    expect(within(screen.getByRole('link', { name: /Défi du jour/ })).queryByText('Record')).not.toBeInTheDocument();
  });

  it('hides records from visitors', () => {
    render(<ModeCardRow modes={GAME_MODES} records={[]} showRecords={false} />);
    expect(screen.queryByText('Record')).not.toBeInTheDocument();
    expect(screen.queryByText('Pas encore joué')).not.toBeInTheDocument();
  });

  it('links straight to the lesson when one is given', () => {
    render(<ModeCardRow modes={[findMode('quiz')!]} records={[]} lessonId="l1" showRecords={false} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/jeux/quiz/l1');
  });
});

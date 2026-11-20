import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChoiceButton } from '@/components/game/ChoiceButton';
import { ComboBadge } from '@/components/game/ComboBadge';
import { GameProgress } from '@/components/game/GameProgress';
import { AnswerFeedback } from '@/components/game/AnswerFeedback';
import { GameHeader } from '@/components/game/GameHeader';
import { GameLoader } from '@/components/game/GameLoader';

describe('ChoiceButton', () => {
  it('is clickable while idle', async () => {
    const onClick = vi.fn();
    render(<ChoiceButton state="idle" onClick={onClick}>Bonjour</ChoiceButton>);
    await userEvent.click(screen.getByRole('button', { name: 'Bonjour' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('says a right answer in words and stops taking clicks', async () => {
    const onClick = vi.fn();
    render(<ChoiceButton state="correct" onClick={onClick}>Bonjour</ChoiceButton>);
    const button = screen.getByRole('button', { name: /Bonjour/ });
    expect(button).toHaveTextContent('Bonne réponse');
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('says a wrong answer in words', () => {
    render(<ChoiceButton state="wrong">Merci</ChoiceButton>);
    expect(screen.getByRole('button', { name: /Merci/ })).toHaveTextContent('Mauvaise réponse');
  });

  it('disables the other choices once answered', () => {
    render(<ChoiceButton state="dim">Salut</ChoiceButton>);
    expect(screen.getByRole('button', { name: 'Salut' })).toBeDisabled();
  });
});

describe('ComboBadge', () => {
  it('shows nothing at ×1', () => {
    const { container } = render(<ComboBadge multiplier={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('announces the combo', () => {
    render(<ComboBadge multiplier={3} />);
    expect(screen.getByRole('status')).toHaveTextContent('Combo ×3');
  });
});

describe('GameProgress', () => {
  it('keeps its value between 0 and 100', () => {
    render(<GameProgress value={150} />);
    expect(screen.getByRole('progressbar', { name: 'Progression de la partie' })).toHaveAttribute('aria-valuenow', '100');
  });
});

describe('AnswerFeedback', () => {
  it('confirms a right answer and moves on', async () => {
    const onNext = vi.fn();
    render(<AnswerFeedback isCorrect correctAnswer="Bonjour" isLast={false} onNext={onNext} />);
    expect(screen.getByText('Bonne réponse !')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Suivante/ }));
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('gives the right answer after a mistake and offers the results on the last question', () => {
    render(<AnswerFeedback isCorrect={false} correctAnswer="Bonjour" isLast onNext={() => {}} />);
    expect(screen.getByText('La bonne réponse était : Bonjour')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Voir les résultats/ })).toBeInTheDocument();
  });
});

describe('GameHeader', () => {
  it('shows the back link, the title and the combo', () => {
    render(<GameHeader backHref="/jeux/quiz" title="Quiz" right={<span>3 / 10</span>} combo={2} />);
    expect(screen.getByRole('link', { name: /Quitter/ })).toHaveAttribute('href', '/jeux/quiz');
    expect(screen.getByText('Quiz')).toBeInTheDocument();
    expect(screen.getByText('3 / 10')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Combo ×2');
  });
});

describe('GameLoader', () => {
  it('announces loading', () => {
    render(<GameLoader label="Prépare-toi..." />);
    expect(screen.getByRole('status')).toHaveTextContent('Prépare-toi...');
  });
});

describe('GameProgress on a dark background', () => {
  it('uses a visible fill', () => {
    render(<GameProgress value={55} onDark />);
    const bar = screen.getByRole('progressbar');
    expect(bar.className).toContain('bg-white/20');
    expect((bar.firstChild as HTMLElement).className).toContain('bg-green');
  });
});

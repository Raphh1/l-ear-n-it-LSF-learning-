import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ModuleProgressList } from '@/components/profile/ModuleProgressList';
import type { Module } from '@/lib/types';
import type { ModuleProgress } from '@/lib/profile';

const item = (id: number, completedLessons: number): ModuleProgress => ({
  module: {
    id, title: `Module ${id}`, description: null, level: 1, sortOrder: id, lessonCount: 4,
    hasPhraseLessons: false, hasSignLessons: true, theme: 'bases', progress: null,
  } satisfies Module,
  completedLessons,
  totalLessons: 4,
  percent: completedLessons * 25,
});

describe('ModuleProgressList', () => {
  it('lists only started modules', () => {
    render(<ModuleProgressList moduleProgress={[item(1, 2), item(2, 0)]} totalModules={2} modulesStarted={1} isLoading={false} />);
    expect(screen.getByText('Module 1')).toBeInTheDocument();
    expect(screen.queryByText('Module 2')).not.toBeInTheDocument();
    expect(screen.getByText('1 / 2 commencé')).toBeInTheDocument();
  });

  it('shows an empty state linking to modules when none is started', () => {
    render(<ModuleProgressList moduleProgress={[item(1, 0)]} totalModules={1} modulesStarted={0} isLoading={false} />);
    expect(screen.getByText('Aucun module commencé pour l\'instant.')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/modules');
  });
});

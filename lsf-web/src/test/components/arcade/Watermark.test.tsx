import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';

describe('watermark', () => {
  it('is hidden from assistive technologies', () => {
    const { container } = render(<ArcadeHeader title="Modules" watermark="Apprendre" />);
    const mark = container.querySelector('[data-watermark]');
    expect(mark).toHaveTextContent('Apprendre');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
  });

  it('leaves the page title as the only heading', () => {
    render(<ArcadeHeader title="Modules" watermark="Apprendre" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Modules');
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });

  it('renders nothing extra without a watermark', () => {
    const { container } = render(<ArcadeHeader title="Modules" />);
    expect(container.querySelector('[data-watermark]')).toBeNull();
  });
});

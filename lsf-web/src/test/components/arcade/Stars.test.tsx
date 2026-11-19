import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Stars } from '@/components/arcade/Stars';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';

describe('Stars', () => {
  it.each([
    [0, '0 étoile sur 3'],
    [1, '1 étoile sur 3'],
    [2, '2 étoiles sur 3'],
    [3, '3 étoiles sur 3'],
  ])('labels %i stars', (count, label) => {
    render(<Stars count={count} />);
    expect(screen.getByRole('img', { name: label })).toBeInTheDocument();
  });

  it('fills as many stars as earned', () => {
    const { container } = render(<Stars count={2} />);
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-filled="false"]')).toHaveLength(1);
  });
});

describe('SegmentMeter', () => {
  it('exposes its value as a meter', () => {
    const { container } = render(<SegmentMeter value={2} label="Niveau du module" />);
    const meter = screen.getByRole('meter', { name: 'Niveau du module' });
    expect(meter).toHaveAttribute('aria-valuenow', '2');
    expect(meter).toHaveAttribute('aria-valuemax', '3');
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-filled="false"]')).toHaveLength(1);
  });
});

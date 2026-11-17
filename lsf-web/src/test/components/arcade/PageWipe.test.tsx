import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';

const reduced = vi.fn(() => false);
vi.mock('framer-motion', async importOriginal => ({
  ...(await importOriginal<typeof import('framer-motion')>()),
  useReducedMotion: () => reduced(),
}));

// La variable de module doit repartir de zéro à chaque test
async function loadPageWipe() {
  vi.resetModules();
  return (await import('@/components/arcade/PageWipe')).PageWipe;
}

describe('PageWipe', () => {
  beforeEach(() => reduced.mockReturnValue(false));

  it('does not cover the page on first load', async () => {
    const PageWipe = await loadPageWipe();
    const { container } = render(<PageWipe />);
    expect(container).toBeEmptyDOMElement();
  });

  it('plays on later navigations without blocking clicks or screen readers', async () => {
    const PageWipe = await loadPageWipe();
    render(<PageWipe />).unmount();
    const { container } = render(<PageWipe />);
    const overlay = container.firstElementChild!;
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay).toHaveClass('pointer-events-none');
    expect(overlay.children).toHaveLength(2);
  });

  it('stays off when the user prefers reduced motion', async () => {
    reduced.mockReturnValue(true);
    const PageWipe = await loadPageWipe();
    render(<PageWipe />).unmount();
    const { container } = render(<PageWipe />);
    expect(container).toBeEmptyDOMElement();
  });
});

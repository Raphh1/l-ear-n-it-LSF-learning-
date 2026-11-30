import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { comboMultiplier, nextStreak } from '@/lib/combo';
import { accuracyPercent, starsForPercent } from '@/lib/stars';
import { useCombo } from '@/components/game/useCombo';

describe('comboMultiplier', () => {
  it.each([[0, 1], [2, 1], [3, 2], [5, 2], [6, 3], [20, 3]])('streak %i gives ×%i', (streak, expected) => {
    expect(comboMultiplier(streak)).toBe(expected);
  });
});

describe('nextStreak', () => {
  it('grows on a right answer and resets on a wrong one', () => {
    expect(nextStreak(2, true)).toBe(3);
    expect(nextStreak(5, false)).toBe(0);
  });
});

describe('starsForPercent', () => {
  it.each([[0, 0], [49, 0], [50, 1], [79, 1], [80, 2], [99, 2], [100, 3]])('%i %% gives %i stars', (percent, expected) => {
    expect(starsForPercent(percent)).toBe(expected);
  });
});

describe('accuracyPercent', () => {
  it('rounds down and survives an empty game', () => {
    expect(accuracyPercent(4, 5)).toBe(80);
    expect(accuracyPercent(2, 3)).toBe(66);
    expect(accuracyPercent(0, 0)).toBe(0);
  });
});

describe('useCombo', () => {
  it('reaches ×2 on the third right answer in a row', () => {
    const { result } = renderHook(() => useCombo());
    const applied: number[] = [];
    act(() => { applied.push(result.current.register(true)); });
    act(() => { applied.push(result.current.register(true)); });
    act(() => { applied.push(result.current.register(true)); });

    expect(applied).toEqual([1, 1, 2]);
    expect(result.current.multiplier).toBe(2);
    expect(result.current.streak).toBe(3);
  });

  it('drops to ×1 on a mistake but remembers the best combo', () => {
    const { result } = renderHook(() => useCombo());
    for (let i = 0; i < 3; i++) act(() => { result.current.register(true); });
    act(() => { result.current.register(false); });

    expect(result.current.multiplier).toBe(1);
    expect(result.current.best).toBe(2);
  });

  it('resets everything', () => {
    const { result } = renderHook(() => useCombo());
    for (let i = 0; i < 6; i++) act(() => { result.current.register(true); });
    act(() => { result.current.reset(); });

    expect(result.current).toMatchObject({ streak: 0, multiplier: 1, best: 1 });
  });
});

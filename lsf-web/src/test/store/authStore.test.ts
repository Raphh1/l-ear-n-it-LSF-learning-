import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

describe('authStore.hydrate', () => {
  beforeEach(() => useAuthStore.setState({ user: null, hasHydrated: false }));

  it('starts not hydrated', () => {
    expect(useAuthStore.getState().hasHydrated).toBe(false);
  });

  it('is hydrated once the session is known', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ id: 'u1', username: 'lea' });
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState()).toMatchObject({ hasHydrated: true, user: { username: 'lea' } });
  });

  it('is hydrated even without a session', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('401'));
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState()).toMatchObject({ hasHydrated: true, user: null });
  });
});

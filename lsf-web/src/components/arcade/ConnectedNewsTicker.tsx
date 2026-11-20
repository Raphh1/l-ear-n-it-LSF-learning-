'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { buildTickerItems, showTicker } from '@/lib/ticker';
import { useAuthStore } from '@/store/authStore';
import { useDashboardStore } from '@/store/dashboardStore';
import { NewsTicker } from './NewsTicker';

export function ConnectedNewsTicker() {
  const pathname = usePathname();
  const user = useAuthStore(s => s.user);
  const hasHydrated = useAuthStore(s => s.hasHydrated);
  const data = useDashboardStore();
  const load = useDashboardStore(s => s.load);
  const visible = showTicker(pathname);

  // Rechargé à chaque changement de page : le store ignore l'appel si les données ont moins d'une minute
  useEffect(() => {
    if (hasHydrated && visible) load(user?.id ?? null);
  }, [hasHydrated, visible, user?.id, pathname, load]);

  if (!visible || !hasHydrated) return null;

  return (
    <NewsTicker
      items={buildTickerItems({
        username: user?.username ?? null,
        signCount: data.signCount,
        daily: data.daily,
        leaderboard: data.leaderboard,
        quests: data.quests,
        dueCount: data.dueCount,
        badges: data.badges,
      })}
    />
  );
}

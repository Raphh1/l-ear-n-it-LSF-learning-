import { create } from 'zustand';
import { badgesApi, type BadgeDto } from '@/lib/api/badges';
import { dailyApi, type DailyChallenge } from '@/lib/api/daily';
import { questsApi } from '@/lib/api/quests';
import { revisionApi } from '@/lib/api/revision';
import { scoresApi, type GlobalLeaderboardEntry } from '@/lib/api/scores';
import { signsApi } from '@/lib/api/signs';
import type { DailyQuest } from '@/lib/types';

const MAX_AGE_MS = 60_000;

interface DashboardState {
  daily: DailyChallenge | null;
  leaderboard: GlobalLeaderboardEntry[];
  quests: DailyQuest[] | null;
  dueCount: number | null;
  badges: BadgeDto[] | null;
  signCount: number | null;
  loadedFor: string | null;
  loadedAt: number;
  load: (userId: string | null) => Promise<void>;
}

const optional = <T,>(p: Promise<T>) => p.catch(() => null);

// Partagé par le bandeau et les tuiles des pages : un seul aller-retour par minute et par session
export const useDashboardStore = create<DashboardState>((set, get) => ({
  daily: null,
  leaderboard: [],
  quests: null,
  dueCount: null,
  badges: null,
  signCount: null,
  loadedFor: null,
  loadedAt: 0,

  load: async (userId) => {
    const key = userId ?? 'visiteur';
    const { loadedFor, loadedAt } = get();
    if (loadedFor === key && Date.now() - loadedAt < MAX_AGE_MS) return;
    set({ loadedFor: key, loadedAt: Date.now() });

    const [daily, leaderboard, signs, quests, due, badges] = await Promise.all([
      optional(dailyApi.getToday()),
      optional(scoresApi.getGlobalLeaderboard()),
      optional(signsApi.getAll({ page: 1, pageSize: 1 })),
      userId ? optional(questsApi.getToday()) : null,
      userId ? optional(revisionApi.getDueSigns()) : null,
      userId ? optional(badgesApi.getMyBadges()) : null,
    ]);

    if (get().loadedFor !== key) return;
    set({
      daily,
      leaderboard: leaderboard ?? [],
      signCount: signs?.totalCount ?? null,
      quests,
      dueCount: due?.length ?? null,
      badges,
    });
  },
}));

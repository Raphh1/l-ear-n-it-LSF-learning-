'use client';

import { DailyTile } from '@/components/dashboard/DailyTile';
import { LeaderboardTile } from '@/components/dashboard/LeaderboardTile';
import { SignupTile } from '@/components/dashboard/SignupTile';
import { StreakTile } from '@/components/dashboard/StreakTile';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';

export function HomeTiles() {
  const user = useAuthStore(s => s.user);
  const progress = useProgressStore(s => s.progress);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <DailyTile />
      <LeaderboardTile />
      {user ? <StreakTile streakDays={progress?.streakDays ?? 0} /> : <SignupTile />}
    </div>
  );
}

'use client';

import { DailyTile } from '@/components/dashboard/DailyTile';
import { LeaderboardTile } from '@/components/dashboard/LeaderboardTile';
import { QuestTile } from '@/components/dashboard/QuestTile';
import { ReviewTile } from '@/components/dashboard/ReviewTile';
import { SignupTile } from '@/components/dashboard/SignupTile';
import { useAuthStore } from '@/store/authStore';

export function GamesTiles() {
  const user = useAuthStore(s => s.user);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {user ? <ReviewTile /> : <DailyTile />}
      {user ? <QuestTile /> : <SignupTile />}
      <LeaderboardTile />
    </div>
  );
}

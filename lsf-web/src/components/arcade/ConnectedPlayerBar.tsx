'use client';

import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { PlayerBar } from './PlayerBar';

export function ConnectedPlayerBar() {
  const user = useAuthStore(s => s.user);
  const progress = useProgressStore(s => s.progress);

  if (!user || !progress) return null;

  return <PlayerBar username={user.username} xpTotal={progress.xpTotal} streakDays={progress.streakDays} />;
}

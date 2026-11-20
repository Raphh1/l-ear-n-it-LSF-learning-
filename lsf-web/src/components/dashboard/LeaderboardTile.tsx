'use client';

import { InfoTile } from '@/components/arcade/InfoTile';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useDashboardStore } from '@/store/dashboardStore';

const fr = (n: number) => n.toLocaleString('fr-FR');

export function LeaderboardTile() {
  const leaderboard = useDashboardStore(s => s.leaderboard);
  const username = useAuthStore(s => s.user?.username);
  const top3 = leaderboard.slice(0, 3);

  return (
    <InfoTile
      color="white"
      kicker="Les meilleurs joueurs"
      title="Top 3"
      href="/jeux/classement"
      action="Voir le classement"
      className="border-t-[6px] border-magenta"
    >
      {top3.length === 0 ? (
        <p className="font-bold">Personne n&apos;a encore joué.</p>
      ) : (
        <ol className="flex flex-col">
          {top3.map(entry => {
            const me = entry.username === username;
            return (
              <li key={entry.username} className={cn('flex items-center gap-3 border-b-2 border-night/15 px-2 py-1.5 font-bold', me && 'bg-yellow')}>
                <span className="w-6 font-title text-2xl font-extrabold italic">{entry.rank}</span>
                <span className="min-w-0 flex-1 truncate">{entry.username}{me && ' (toi)'}</span>
                <span>{fr(entry.totalScore)} points</span>
              </li>
            );
          })}
        </ol>
      )}
    </InfoTile>
  );
}

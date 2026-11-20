import { InfoTile } from '@/components/arcade/InfoTile';
import { cn } from '@/lib/utils';

const fr = (n: number) => n.toLocaleString('fr-FR');
const WEEK = 7;

export function StreakTile({ streakDays }: { streakDays: number }) {
  const lit = Math.min(streakDays, WEEK);

  return (
    <InfoTile color="green" kicker="Ta série" title={`${fr(streakDays)} ${streakDays > 1 ? 'jours' : 'jour'}`} href="/profile" action="Voir mon profil">
      <span role="meter" aria-label="Jours de série sur la semaine" aria-valuenow={lit} aria-valuemin={0} aria-valuemax={WEEK} className="flex gap-1.5">
        {Array.from({ length: WEEK }, (_, i) => (
          <span key={i} className={cn('h-7 flex-1 -skew-x-12', i < lit ? 'bg-night' : 'bg-night/15')} />
        ))}
      </span>
      <p className="text-sm font-bold">
        {streakDays === 0 ? 'Joue une partie pour lancer ta série.' : 'Reviens demain pour la prolonger.'}
      </p>
    </InfoTile>
  );
}

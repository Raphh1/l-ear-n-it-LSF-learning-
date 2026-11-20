'use client';

import { InfoTile } from '@/components/arcade/InfoTile';
import { useDashboardStore } from '@/store/dashboardStore';

export function ReviewTile() {
  const dueCount = useDashboardStore(s => s.dueCount);
  const title = dueCount === null ? '—' : `${dueCount.toLocaleString('fr-FR')} ${dueCount > 1 ? 'signes' : 'signe'}`;

  return (
    <InfoTile color="blue" kicker="À réviser aujourd'hui" title={title} href="/jeux/srs" action="Lancer la révision">
      <p className="text-sm font-bold">
        {dueCount ? 'Revois-les maintenant pour ne pas les oublier.' : "Rien à revoir pour l'instant, reviens demain."}
      </p>
    </InfoTile>
  );
}

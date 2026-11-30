'use client';

import { Check } from 'lucide-react';
import { InfoTile } from '@/components/arcade/InfoTile';
import { useDashboardStore } from '@/store/dashboardStore';

export function QuestTile() {
  const quests = useDashboardStore(s => s.quests);
  const done = quests?.filter(q => q.isCompleted).length ?? 0;
  const title = quests && quests.length > 0 ? `${done} / ${quests.length}` : '—';

  return (
    <InfoTile color="orange" kicker="Quêtes du jour" title={title} href="/profile" action="Voir mes quêtes">
      {quests && quests.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {quests.map(q => (
            <li key={q.questType} className="flex items-center gap-2 text-sm font-bold">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center bg-night text-white">
                {q.isCompleted && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">{q.label}</span>
              <span>{q.isCompleted ? 'Terminée' : `${q.currentValue} / ${q.targetValue}`}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm font-bold">Les quêtes du jour arrivent bientôt.</p>
      )}
    </InfoTile>
  );
}

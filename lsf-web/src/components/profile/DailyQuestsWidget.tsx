'use client';

import { Check } from 'lucide-react';
import type { DailyQuest } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/arcade/Skeleton';
import { GameProgress } from '@/components/game/GameProgress';
import { ProfileSection } from './ProfileSection';

interface Props {
  quests: DailyQuest[] | null;
  isLoading: boolean;
}

export function DailyQuestsWidget({ quests, isLoading }: Props) {
  if (isLoading) {
    return (
      <ProfileSection title="Quêtes du jour">
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
      </ProfileSection>
    );
  }

  if (!quests || quests.length === 0) return null;

  const allDone = quests.every((q) => q.isCompleted);

  return (
    <ProfileSection title="Quêtes du jour" aside={allDone ? 'Toutes complétées !' : undefined}>
      <ul className="flex flex-col gap-2">
        {quests.map((quest) => (
          <li key={quest.questType} className={cn('flex flex-col gap-3 p-4', quest.isCompleted ? 'bg-green' : 'bg-white')}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-chalk">
                  {quest.isCompleted && <Check className="h-4 w-4" strokeWidth={3} aria-label="Terminée" />}
                </span>
                <span className="font-bold">{quest.label}</span>
              </span>
              <span className="shrink-0 font-title text-lg font-extrabold italic">+{quest.xpReward} XP</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-chalk">
                <GameProgress value={(quest.currentValue / quest.targetValue) * 100} label={`Progression de la quête ${quest.label}`} />
              </div>
              <span className="w-12 text-right font-bold tabular-nums">{quest.currentValue}/{quest.targetValue}</span>
            </div>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

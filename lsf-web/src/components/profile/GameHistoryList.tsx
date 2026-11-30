'use client';

import { Clock, Target } from 'lucide-react';
import type { GameSession } from '@/lib/types';
import { findMode } from '@/lib/games';
import { CutBlock } from '@/components/arcade/CutBlock';
import { Skeleton } from '@/components/arcade/Skeleton';
import { ProfileSection } from './ProfileSection';

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m} min ${String(sec).padStart(2, '0')} s` : `${sec} s`;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function GameHistoryList({ sessions, isLoading }: { sessions: GameSession[]; isLoading: boolean }) {
  return (
    <ProfileSection title="Historique des parties">
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16" />)}
        </div>
      ) : sessions.length === 0 ? (
        <p className="bg-white p-6 text-center font-bold">Aucune partie jouée pour l&apos;instant.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {sessions.map((s, i) => {
            const mode = findMode(s.gameType);
            const accuracy = s.correctCount != null && s.wrongCount != null && s.correctCount + s.wrongCount > 0
              ? Math.round((s.correctCount / (s.correctCount + s.wrongCount)) * 100)
              : null;
            return (
              <li key={i} className="flex items-center gap-3 bg-white px-4 py-3">
                <CutBlock
                  as="span"
                  color={mode?.color ?? 'orange'}
                  cut="sm"
                  className="w-24 shrink-0 truncate px-2 py-0.5 text-center font-title text-sm font-extrabold uppercase italic"
                >
                  {mode?.title ?? s.gameType}
                </CutBlock>

                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{s.lessonTitle}</span>
                  <span className="block text-sm text-night/70">{formatDate(s.playedAt)}</span>
                </span>

                <span className="flex shrink-0 items-center gap-3 text-sm font-bold">
                  {accuracy !== null && (
                    <span className="hidden items-center gap-1 sm:flex"><Target className="h-4 w-4" aria-hidden="true" /> {accuracy} %</span>
                  )}
                  {s.durationSeconds != null && (
                    <span className="hidden items-center gap-1 sm:flex"><Clock className="h-4 w-4" aria-hidden="true" /> {formatDuration(s.durationSeconds)}</span>
                  )}
                  <span className="font-title text-lg font-extrabold italic">
                    {s.score}{mode?.recordUnit ? ` ${mode.recordUnit}` : ''}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </ProfileSection>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { modulesApi } from '@/lib/api/modules';
import { pickLessonToContinue, pickModuleToContinue } from '@/lib/continueLesson';
import { useAuthStore } from '@/store/authStore';
import { useDashboardStore } from '@/store/dashboardStore';
import type { Module } from '@/lib/types';
import { buildHomeMenuItems, type HomeMenuData } from './homeMenuItems';

export function useHomeMenu() {
  const user = useAuthStore(s => s.user);
  const dashboard = useDashboardStore();
  const [modules, setModules] = useState<Module[] | null>(null);
  const [continueState, setContinueState] = useState<{ moduleId: number; data: HomeMenuData['continueTo'] } | null>(null);

  // La progression dépend de la session : on recharge les modules quand l'utilisateur change
  useEffect(() => {
    modulesApi.getAll().then(setModules).catch(() => setModules([]));
  }, [user?.id]);

  const target = useMemo(() => (user && modules ? pickModuleToContinue(modules) : null), [user, modules]);

  useEffect(() => {
    if (!target) return;
    modulesApi.getById(target.id)
      .then(detail => {
        const next = pickLessonToContinue(detail);
        const stars = detail.progress ? `${detail.progress.starsEarned} / ${detail.progress.starsMax}` : '—';
        setContinueState({ moduleId: target.id, data: next && {
          moduleTitle: detail.title,
          lessonTitle: next.lesson.title,
          lessonId: next.lesson.id,
          number: next.number,
          moduleStars: stars,
        } });
      })
      .catch(() => setContinueState({ moduleId: target.id, data: null }));
  }, [target]);

  const continueTo = target && continueState?.moduleId === target.id ? continueState.data : null;
  const { daily, leaderboard, signCount, dueCount, quests } = dashboard;

  return useMemo(
    () => buildHomeMenuItems({
      username: user?.username ?? null,
      continueTo,
      signCount,
      moduleCount: modules?.length ?? null,
      daily: daily && { alreadyPlayed: daily.alreadyPlayed, wasCorrect: daily.wasCorrect },
      leaderboard,
      dueCount,
      quests: quests && quests.length > 0 ? { done: quests.filter(q => q.isCompleted).length, total: quests.length } : null,
    }),
    [user, continueTo, signCount, modules, daily, leaderboard, dueCount, quests],
  );
}

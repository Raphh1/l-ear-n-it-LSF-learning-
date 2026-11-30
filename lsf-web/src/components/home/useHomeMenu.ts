'use client';

import { useEffect, useMemo, useState } from 'react';
import { modulesApi } from '@/lib/api/modules';
import { signsApi } from '@/lib/api/signs';
import { dailyApi } from '@/lib/api/daily';
import { scoresApi, type GlobalLeaderboardEntry } from '@/lib/api/scores';
import { pickLessonToContinue, pickModuleToContinue } from '@/lib/continueLesson';
import { useAuthStore } from '@/store/authStore';
import type { Module } from '@/lib/types';
import { buildHomeMenuItems, type HomeMenuData } from './homeMenuItems';

export function useHomeMenu() {
  const user = useAuthStore(s => s.user);
  const [modules, setModules] = useState<Module[] | null>(null);
  const [signCount, setSignCount] = useState<number | null>(null);
  const [daily, setDaily] = useState<HomeMenuData['daily']>(null);
  const [leaderboard, setLeaderboard] = useState<GlobalLeaderboardEntry[]>([]);
  const [continueState, setContinueState] = useState<{ moduleId: number; data: HomeMenuData['continueTo'] } | null>(null);

  // La progression dépend de la session : on recharge les modules quand l'utilisateur change
  useEffect(() => {
    modulesApi.getAll().then(setModules).catch(() => setModules([]));
  }, [user?.id]);

  useEffect(() => {
    signsApi.getAll({ page: 1, pageSize: 1 }).then(r => setSignCount(r.totalCount)).catch(() => {});
    dailyApi.getToday().then(d => setDaily({ alreadyPlayed: d.alreadyPlayed, wasCorrect: d.wasCorrect })).catch(() => {});
    scoresApi.getGlobalLeaderboard().then(setLeaderboard).catch(() => {});
  }, []);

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

  return useMemo(
    () => buildHomeMenuItems({
      username: user?.username ?? null,
      continueTo,
      signCount,
      moduleCount: modules?.length ?? null,
      daily,
      leaderboard,
    }),
    [user, continueTo, signCount, modules, daily, leaderboard],
  );
}

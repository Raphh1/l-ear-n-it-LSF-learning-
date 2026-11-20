'use client';

import Link from 'next/link';
import { Flame, BookOpen, Trophy, Heart } from 'lucide-react';
import { CutBlock } from '@/components/arcade/CutBlock';
import type { ArcadeColor } from '@/components/arcade/palette';

interface Props {
  streakDays: number;
  lessonsCompleted: number;
  modulesCompleted: number;
  totalModules: number;
  favoriteCount: number;
  isLoading: boolean;
}

export function ProfileStats({
  streakDays, lessonsCompleted, modulesCompleted, totalModules, favoriteCount, isLoading,
}: Props) {
  const stats: { icon: typeof Flame; label: string; value: string; color: ArcadeColor }[] = [
    { icon: Flame, label: 'Jours de série', value: isLoading ? '—' : String(streakDays), color: 'orange' },
    { icon: BookOpen, label: 'Leçons terminées', value: isLoading ? '—' : String(lessonsCompleted), color: 'yellow' },
    { icon: Trophy, label: 'Modules terminés', value: isLoading ? '—' : `${modulesCompleted} / ${totalModules}`, color: 'green' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map(({ icon: Icon, label, value, color }) => (
        <CutBlock key={label} color={color} className="flex flex-col gap-3 p-5">
          <Icon className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
          <span className="flex flex-col">
            <span className="font-title text-4xl font-extrabold italic leading-none">{value}</span>
            <span className="mt-1 text-sm font-bold">{label}</span>
          </span>
        </CutBlock>
      ))}

      <Link
        href="/favorites"
        className="cut flex flex-col gap-3 bg-magenta p-5 text-white focus-visible:outline-3 focus-visible:outline-offset-[-6px] focus-visible:outline-night transition-transform duration-150 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <Heart className="h-6 w-6 fill-white" strokeWidth={2.5} aria-hidden="true" />
        <span className="mt-auto flex flex-col">
          <span className="font-title text-4xl font-extrabold italic leading-none">{favoriteCount}</span>
          <span className="mt-1 text-sm font-bold">Mes favoris →</span>
        </span>
      </Link>
    </div>
  );
}

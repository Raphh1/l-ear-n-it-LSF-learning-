'use client';

import Link from 'next/link';
import { TrendingUp, TrendingDown, Target, BookOpen, Check, X } from 'lucide-react';
import type { GlobalStats } from '@/lib/types';
import { CutBlock } from '@/components/arcade/CutBlock';
import { Skeleton } from '@/components/arcade/Skeleton';
import type { ArcadeColor } from '@/components/arcade/palette';
import { GameProgress } from '@/components/game/GameProgress';
import { ProfileSection } from './ProfileSection';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color: ArcadeColor;
}

function StatCard({ icon, label, value, sub, color }: StatCardProps) {
  return (
    <CutBlock color={color} className="flex flex-col gap-3 p-5">
      {icon}
      <span>
        <span className="block font-title text-3xl font-extrabold italic leading-none">{value}</span>
        <span className="mt-1 block text-sm font-bold">{label}</span>
        {sub && <span className="block text-sm">{sub}</span>}
      </span>
    </CutBlock>
  );
}

function SignLink({ label, word, slug, icon, color }: { label: string; word: string; slug: string; icon: React.ReactNode; color: ArcadeColor }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-1 text-sm font-bold uppercase tracking-widest">{icon} {label}</span>
      <Link href={`/dictionnaire/${slug}`} className="w-fit hover:underline hover:decoration-2 hover:underline-offset-4">
        <CutBlock as="span" color={color} cut="sm" className="block px-3 py-1 font-title text-xl font-extrabold uppercase italic">{word}</CutBlock>
      </Link>
    </div>
  );
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function ProfileGlobalStats({ stats, isLoading }: { stats: GlobalStats | null; isLoading: boolean }) {
  if (isLoading) {
    return (
      <ProfileSection title="Statistiques">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
      </ProfileSection>
    );
  }

  if (!stats || stats.totalSignsPracticed === 0) {
    return (
      <ProfileSection title="Statistiques">
        <div className="bg-white p-6 text-center">
          <p className="font-bold">Aucune pratique enregistrée pour l&apos;instant.</p>
          <p className="mt-1 text-night/75">Lance-toi dans un jeu ou une leçon pour voir tes statistiques ici.</p>
        </div>
      </ProfileSection>
    );
  }

  const total = stats.totalCorrect + stats.totalWrong;
  const iconClass = 'h-6 w-6';

  return (
    <ProfileSection title="Statistiques" aside={stats.lastPracticeAt && `Dernière pratique : ${formatDate(stats.lastPracticeAt)}`}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={<BookOpen className={iconClass} aria-hidden="true" />} label="Signes pratiqués" value={stats.totalSignsPracticed} color="yellow" />
        <StatCard icon={<Target className={iconClass} aria-hidden="true" />} label="Taux de réussite" value={`${stats.successRate} %`} sub={`${total} tentatives`} color="blue" />
        <StatCard icon={<Check className={iconClass} strokeWidth={3} aria-hidden="true" />} label="Bonnes réponses" value={stats.totalCorrect} color="green" />
        <StatCard icon={<X className={iconClass} strokeWidth={3} aria-hidden="true" />} label="Erreurs" value={stats.totalWrong} color="orange" />
      </div>

      <div className="flex flex-col gap-4 bg-white p-5">
        <p className="text-sm font-bold uppercase tracking-widest">Réussite globale</p>
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-chalk">
            <GameProgress value={stats.successRate} label="Réussite globale" />
          </div>
          <span className="w-16 text-right font-title text-xl font-extrabold italic">{stats.successRate} %</span>
        </div>

        {(stats.bestSignWord || stats.hardestSignWord) && (
          <div className="flex flex-wrap gap-8 border-t-2 border-night pt-4">
            {stats.bestSignWord && stats.bestSignSlug && (
              <SignLink label="Mieux maîtrisé" word={stats.bestSignWord} slug={stats.bestSignSlug} icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />} color="green" />
            )}
            {stats.hardestSignWord && stats.hardestSignSlug && (
              <SignLink label="À retravailler" word={stats.hardestSignWord} slug={stats.hardestSignSlug} icon={<TrendingDown className="h-4 w-4" aria-hidden="true" />} color="orange" />
            )}
          </div>
        )}
      </div>
    </ProfileSection>
  );
}

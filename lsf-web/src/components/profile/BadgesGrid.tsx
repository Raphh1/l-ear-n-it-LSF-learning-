'use client';

import type { BadgeDto } from '@/lib/api/badges';
import { cn } from '@/lib/utils';
import { ProfileSection } from './ProfileSection';

export function BadgesGrid({ badges }: { badges: BadgeDto[] }) {
  const earned = badges.filter((b) => b.earned).length;

  return (
    <ProfileSection title="Badges" aside={`${earned} / ${badges.length} obtenus`}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {badges.map((badge) => (
          <li
            key={badge.slug}
            title={badge.description}
            className={cn('cut flex flex-col items-center gap-2 p-4 text-center', badge.earned ? 'bg-yellow' : 'bg-chalk')}
          >
            <span aria-hidden="true" className={cn('text-4xl', !badge.earned && 'opacity-30 grayscale')}>{badge.icon}</span>
            <span className="font-title font-extrabold uppercase italic leading-tight">{badge.title}</span>
            <span className="text-xs font-bold">
              {badge.earned && badge.earnedAt
                ? new Date(badge.earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
                : badge.earned ? 'Obtenu' : 'Pas encore obtenu'}
            </span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

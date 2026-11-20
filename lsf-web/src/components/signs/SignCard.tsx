'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, Play } from 'lucide-react';
import type { SignSummary } from '@/lib/types';
import { signsApi } from '@/lib/api/signs';
import { cn } from '@/lib/utils';
import { useFavoriteStore } from '@/store/favoriteStore';
import { useAuthStore } from '@/store/authStore';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { surfaceClass, type ArcadeColor } from '@/components/arcade/palette';

const CARD_COLORS: ArcadeColor[] = ['yellow', 'blue', 'green', 'orange', 'magenta'];

// Couleur stable par mot : la grille du dictionnaire se colore sans changer à chaque visite
export function cardColor(word: string): ArcadeColor {
  let hash = 0;
  for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return CARD_COLORS[hash % CARD_COLORS.length];
}

interface CardSign {
  id: string;
  word: string;
  slug: string;
  difficulty: number;
}

// Carte commune : le mot en grand, la vidéo Elix se lance au survol.
// Le lien couvre la carte (after:inset-0) ; le bouton favori est posé au-dessus, hors du lien.
export function SignCardFrame({ sign, subtitle }: { sign: CardSign; subtitle?: string }) {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [hovered, setHovered] = useState(false);
  const { user } = useAuthStore();
  const { isFavorite, toggleFavorite } = useFavoriteStore();
  const isFav = user ? isFavorite(sign.id) : false;

  function handleMouseEnter() {
    setHovered(true);
    if (videoSrc === null) {
      const query = sign.word.length === 1 ? `lettre ${sign.word.toLowerCase()}` : sign.word;
      signsApi.getElixVideos(query)
        .then((res) => {
          if (res.videos.length > 0) setVideoSrc(res.videos[0].uri);
        })
        .catch(() => null);
    }
  }

  const showVideo = hovered && videoSrc;

  return (
    <div
      className="cut group relative flex flex-col bg-white transition-transform duration-150 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={cn('relative aspect-square overflow-hidden', showVideo ? 'bg-white' : surfaceClass[cardColor(sign.word)])}>
        {showVideo ? (
          <video src={videoSrc} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-3">
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-8 -right-1 font-title text-[9rem] font-extrabold uppercase italic leading-none opacity-15">
              {sign.word.charAt(0)}
            </span>
            <span aria-hidden="true" className="relative text-center font-title text-3xl font-extrabold uppercase italic leading-none [overflow-wrap:anywhere]">
              {sign.word}
            </span>
          </div>
        )}
        {!showVideo && (
          <span aria-hidden="true" className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center bg-night opacity-0 transition-opacity group-hover:opacity-100">
            <Play className="h-4 w-4 fill-white text-white" />
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <h3 className="truncate font-title text-lg font-extrabold uppercase italic leading-tight">
            <Link href={`/dictionnaire/${sign.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-[-6px] focus-visible:after:outline-night">
              {sign.word}
            </Link>
          </h3>
          {subtitle && <p className="truncate text-sm text-night/70">{subtitle}</p>}
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-2">
          <SegmentMeter value={sign.difficulty || 1} label="Difficulté du signe" />
          {user && (
            <button
              type="button"
              onClick={() => toggleFavorite(sign.id)}
              aria-pressed={isFav}
              aria-label={isFav ? `Retirer ${sign.word} des favoris` : `Ajouter ${sign.word} aux favoris`}
              className={cn('p-1', isFav ? 'bg-magenta text-white' : 'bg-chalk hover:bg-night/10')}
            >
              <Heart className={cn('h-4 w-4', isFav && 'fill-white')} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SignCard({ sign }: { sign: SignSummary }) {
  return <SignCardFrame sign={sign} subtitle={sign.categoryName} />;
}

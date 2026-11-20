'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useFavoriteStore } from '@/store/favoriteStore';
import type { SignSummary } from '@/lib/types';
import { SignCard } from '@/components/signs/SignCard';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { SkewButton } from '@/components/arcade/SkewButton';
import { GameLoader } from '@/components/game/GameLoader';

export default function FavoritesPage() {
  const router = useRouter();
  const { user, hasHydrated } = useAuthStore();
  const { favoriteIds } = useFavoriteStore();

  const [favoriteSigns, setFavoriteSigns] = useState<SignSummary[]>([]);
  const [compatibilityMode, setCompatibilityMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      if (hasHydrated) router.push('/login');
      return;
    }

    const fetchFavorites = async () => {
      try {
        setIsLoading(true);
        const { favoritesApi } = await import('@/lib/api/favorites');
        const result = await favoritesApi.getAll();
        setFavoriteSigns(result.items);
        setCompatibilityMode(result.compatibilityMode);
      } catch (error) {
        console.error('Failed to fetch favorite signs:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFavorites();
  }, [user, hasHydrated, router]); // volontairement sans favoriteIds pour ne pas refetch à chaque clic

  useEffect(() => {
    // Retire de l'affichage les signes retirés des favoris
    if (!isLoading) {
      setFavoriteSigns(prev => prev.filter(s => favoriteIds.includes(s.id)));
    }
  }, [favoriteIds, isLoading]);

  if (!user) return null;

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <ArcadeBackLink href="/profile">Profil</ArcadeBackLink>

        <ArcadeHeader watermark="Favoris"
          kicker="Ma collection"
          kickerColor="magenta"
          title="Mes favoris"
          actions={
            <>
              {compatibilityMode && <span className="bg-white px-2.5 py-1 text-sm font-bold">Mode compatibilité</span>}
              <span className="flex items-center gap-2 font-title text-2xl font-extrabold italic">
                <Heart className="h-6 w-6 fill-magenta stroke-night" aria-hidden="true" />
                {favoriteIds.length} signe{favoriteIds.length !== 1 ? 's' : ''}
              </span>
            </>
          }
        >
          Tous les signes que tu as mis de côté pour les réviser plus facilement.
        </ArcadeHeader>

        {isLoading ? (
          <GameLoader label="Chargement de tes favoris..." />
        ) : favoriteSigns.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {favoriteSigns.map((sign) => <SignCard key={sign.id} sign={sign} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 bg-white px-6 py-16 text-center">
            <Heart className="h-12 w-12 fill-magenta stroke-night" strokeWidth={2} aria-hidden="true" />
            <ArcadeTitle as="h2" size="lg">Aucun favori pour le moment</ArcadeTitle>
            <p className="max-w-md text-lg text-night/80">
              Explore le dictionnaire ou les leçons et clique sur le cœur pour ajouter des signes à ta collection.
            </p>
            <SkewButton href="/dictionnaire" className="mt-2">Explorer le dictionnaire</SkewButton>
          </div>
        )}
      </div>
    </div>
  );
}

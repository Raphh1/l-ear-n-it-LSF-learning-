'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, X, ChevronDown, ChevronUp, ChevronsRight, ChevronsLeft } from 'lucide-react';
import { signsApi } from '@/lib/api/signs';
import { categoriesApi } from '@/lib/api/categories';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { ArcadeInput } from '@/components/arcade/ArcadeInput';
import { Chip } from '@/components/arcade/Chip';
import { Skeleton } from '@/components/arcade/Skeleton';
import { SkewButton } from '@/components/arcade/SkewButton';
import { SignCard } from '@/components/signs/SignCard';
import type { Category, PagedResult, SignSummary } from '@/lib/types';

const PAGE_SIZE = 24;
const pageButton = 'h-11 bg-white px-3 text-night';

export default function DictionnairePage() {
  const [result, setResult] = useState<PagedResult<SignSummary> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  useEffect(() => {
    categoriesApi.getAll().then(setCategories).catch(() => {});
  }, []);

  const fetchSigns = useCallback(() => {
    setIsLoading(true);
    signsApi.getAll({ page, pageSize: PAGE_SIZE, search: search || undefined, categoryId })
      .then(setResult)
      .catch(() => setResult(null))
      .finally(() => setIsLoading(false));
  }, [page, search, categoryId]);

  useEffect(() => {
    const timer = setTimeout(fetchSigns, 300);
    return () => clearTimeout(timer);
  }, [fetchSigns]);

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleCategory(id: number | undefined) {
    setCategoryId(id);
    setPage(1);
  }

  const filteredCategories = categories
    .filter(c => c.name.toLowerCase().includes(categorySearch.toLowerCase()))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const currentCategory = categories.find(c => c.id === categoryId);

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <ArcadeHeader watermark="Signes" kicker="Dictionnaire" kickerColor="green" title="Tous les signes">
          Cherche un mot, survole une carte : la vidéo du signe se lance.
        </ArcadeHeader>

        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2" strokeWidth={2.5} aria-hidden="true" />
          <ArcadeInput
            type="search"
            placeholder="Rechercher un signe..."
            aria-label="Rechercher un signe"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="py-4 pl-12 pr-12 text-lg"
          />
          {search && (
            <button onClick={() => handleSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-chalk" aria-label="Effacer la recherche">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <section className="flex flex-col gap-3 bg-white p-4" aria-labelledby="categories-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="categories-title" className="font-title text-xl font-extrabold uppercase italic">Catégories</h2>
            <button
              onClick={() => {
                setCategoriesExpanded(v => !v);
                if (categoriesExpanded) setCategorySearch('');
              }}
              aria-expanded={categoriesExpanded}
              className="flex items-center gap-1 font-title text-base font-extrabold uppercase italic hover:underline hover:decoration-2 hover:underline-offset-4"
            >
              {categoriesExpanded
                ? <><ChevronUp className="h-4 w-4" aria-hidden="true" /> Réduire</>
                : <><ChevronDown className="h-4 w-4" aria-hidden="true" /> Tout voir</>}
            </button>
          </div>

          {categoriesExpanded && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
              <ArcadeInput
                type="search"
                placeholder="Trouver une catégorie..."
                aria-label="Trouver une catégorie"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                className="bg-chalk py-2 pl-9 text-sm"
              />
            </div>
          )}

          <div className={categoriesExpanded ? 'flex max-h-80 flex-wrap gap-2 overflow-y-auto p-1' : 'flex max-h-11 flex-wrap gap-2 overflow-hidden p-1'}>
            <Chip active={!categoryId} onClick={() => handleCategory(undefined)}>Toutes</Chip>
            {filteredCategories.map(cat => (
              <Chip key={cat.id} active={categoryId === cat.id} onClick={() => handleCategory(cat.id)}>{cat.name}</Chip>
            ))}
            {categorySearch && filteredCategories.length === 0 && <span className="py-1 font-bold">Aucune catégorie trouvée.</span>}
          </div>
        </section>

        {result && !isLoading && (
          <p className="font-bold" aria-live="polite">
            {result.totalCount.toLocaleString('fr-FR')} signe{result.totalCount !== 1 ? 's' : ''}
            {search && <> pour « {search} »</>}
            {currentCategory && <> dans {currentCategory.name}</>}
          </p>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}
          </div>
        ) : result && result.items.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {result.items.map(sign => <SignCard key={sign.id} sign={sign} />)}
            </div>

            {result.totalPages > 1 && (
              <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <SkewButton onClick={() => setPage(1)} disabled={page === 1} className={pageButton} aria-label="Première page">
                  <ChevronsLeft className="h-5 w-5" aria-hidden="true" />
                </SkewButton>
                <SkewButton onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className={pageButton}>Précédent</SkewButton>
                <span className="font-title text-xl font-extrabold italic">{page} / {result.totalPages}</span>
                <SkewButton onClick={() => setPage(p => Math.min(result.totalPages, p + 1))} disabled={page === result.totalPages} className={pageButton}>Suivant</SkewButton>
                <SkewButton onClick={() => setPage(result.totalPages)} disabled={page === result.totalPages} className={pageButton} aria-label="Dernière page">
                  <ChevronsRight className="h-5 w-5" aria-hidden="true" />
                </SkewButton>
              </nav>
            )}
          </>
        ) : (
          <p className="bg-white py-20 text-center font-title text-2xl font-extrabold uppercase italic">Aucun signe trouvé.</p>
        )}
      </div>
    </div>
  );
}

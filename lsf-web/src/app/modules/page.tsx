'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, Hand, Search, X } from 'lucide-react';
import { modulesApi } from '@/lib/api/modules';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { ArcadeInput } from '@/components/arcade/ArcadeInput';
import { CutBlock } from '@/components/arcade/CutBlock';
import { Skeleton } from '@/components/arcade/Skeleton';
import { SkewButton } from '@/components/arcade/SkewButton';
import type { ArcadeColor } from '@/components/arcade/palette';
import { DailyModules } from '@/components/modules/DailyModules';
import { ModuleSection } from '@/components/modules/ModuleSection';
import { ModulesSummary } from '@/components/modules/ModulesSummary';
import { summarizeModules } from '@/lib/moduleSummary';
import type { Module } from '@/lib/types';

const levels = [
  { level: 1, id: 'debutant', label: 'Débutant', description: 'Aucune connaissance en LSF requise. Commence par les bases : alphabet, salutations, chiffres et expressions courantes.' },
  { level: 2, id: 'intermediaire', label: 'Intermédiaire', description: 'Tu maîtrises les bases ? Enrichis ton vocabulaire avec des thématiques plus variées.' },
  { level: 3, id: 'avance', label: 'Avancé', description: 'Pour aller plus loin : expressions complexes, nuances et vocabulaire spécialisé.' },
];

const steps: { text: string; color: ArcadeColor }[] = [
  { text: 'Choisis un module selon ton niveau', color: 'yellow' },
  { text: 'Gagne des étoiles leçon par leçon', color: 'green' },
  { text: 'Affronte le boss du module', color: 'magenta' },
];

const anchorClass = 'font-title text-lg font-extrabold uppercase italic hover:underline hover:decoration-2 hover:underline-offset-4';

export default function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    modulesApi.getAll().then(setModules).finally(() => setIsLoading(false));
  }, []);

  const q = search.trim().toLowerCase();
  const matches = (m: Module) => !q || m.title.toLowerCase().includes(q) || !!m.description?.toLowerCase().includes(q);
  const sorted = [...modules].sort((a, b) => a.sortOrder - b.sortOrder).filter(matches);
  const phraseModules = sorted.filter(m => m.hasPhraseLessons);
  const byLevel = (level: number) => sorted.filter(m => m.level === level && !m.hasPhraseLessons);
  const resultCount = sorted.length;
  const summary = summarizeModules(modules);

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-12">
        <div className="flex flex-col gap-6">
          <ArcadeHeader watermark="Apprendre" kicker="Apprendre" title="Modules">
            Apprends la LSF à ton rythme, du vocabulaire de base jusqu&apos;aux expressions avancées.
          </ArcadeHeader>

          <ol className="flex flex-col gap-2 sm:flex-row sm:gap-4">
            {steps.map((step, i) => (
              <li key={step.text} className="flex items-center gap-2 font-bold">
                <CutBlock as="span" color={step.color} cut="sm" className="flex h-8 w-8 shrink-0 items-center justify-center font-title text-lg font-extrabold">
                  {i + 1}
                </CutBlock>
                {step.text}
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col gap-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2" strokeWidth={2.5} aria-hidden="true" />
            <ArcadeInput
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher un module..."
              aria-label="Rechercher un module"
              className="py-4 pl-12 pr-12 text-lg"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-chalk" aria-label="Effacer la recherche">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {search ? (
            <p className="font-bold" aria-live="polite">
              {resultCount === 0 ? 'Aucun module trouvé' : `${resultCount} module${resultCount > 1 ? 's' : ''} trouvé${resultCount > 1 ? 's' : ''}`}
            </p>
          ) : (
            <nav aria-label="Niveaux" className="flex flex-wrap gap-x-6 gap-y-2">
              {levels.map(l => <a key={l.id} href={`#${l.id}`} className={anchorClass}>{l.label}</a>)}
              <a href="#phrases-section" className={anchorClass}>Phrases</a>
            </nav>
          )}
        </div>

        {summary && !search && <ModulesSummary summary={summary} />}

        {!search && <DailyModules modules={modules} isLoading={isLoading} />}

        {!search && (
          <CutBlock color="green" className="flex items-start gap-4 p-5">
            <Hand className="h-8 w-8 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="font-title text-xl font-extrabold uppercase italic">Tu débutes en LSF ?</p>
              <p className="leading-relaxed">
                Commence par les modules <strong>Débutant</strong> : alphabet, salutations et chiffres, les bases indispensables pour communiquer.
              </p>
              <Link href="#debutant" className="mt-1 flex w-fit items-center gap-1 font-bold underline decoration-2 underline-offset-4">
                Voir les modules Débutant <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </CutBlock>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-52" />)}
          </div>
        ) : modules.length === 0 ? (
          <p className="bg-white py-20 text-center font-bold">Aucun module disponible pour l&apos;instant.</p>
        ) : (
          <div className="flex flex-col gap-14">
            {levels.map(l => {
              const items = byLevel(l.level);
              return items.length > 0 && (
                <ModuleSection key={l.id} id={l.id} title={l.label} description={l.description} modules={items} />
              );
            })}
            {phraseModules.length > 0 && (
              <ModuleSection
                id="phrases-section"
                title="Construction de phrases"
                description="Construis des phrases complètes en LSF, avec la grammaire visuelle propre à la langue des signes."
                modules={phraseModules}
              />
            )}
          </div>
        )}
      </div>

      <SkewButton
        onClick={() => document.getElementById('phrases-section')?.scrollIntoView({ behavior: 'smooth' })}
        className="fixed bottom-6 right-6 z-40"
        aria-label="Aller aux phrases"
      >
        <span className="hidden sm:inline">Phrases</span>
        <ArrowDown className="h-5 w-5" aria-hidden="true" />
      </SkewButton>
    </div>
  );
}

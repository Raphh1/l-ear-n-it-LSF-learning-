'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Tag, Brain, Calendar, Hand } from 'lucide-react';
import { signsApi } from '@/lib/api/signs';
import { revisionApi } from '@/lib/api/revision';
import { useAuthStore } from '@/store/authStore';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SegmentMeter } from '@/components/arcade/SegmentMeter';
import { Skeleton } from '@/components/arcade/Skeleton';
import type { ArcadeColor } from '@/components/arcade/palette';
import { levelLabels } from '@/components/modules/ModuleCard';
import { VariantPicker, type PlayableVideo } from '@/components/signs/VariantPicker';
import { OtherMeanings, toPlayable } from '@/components/signs/OtherMeanings';
import type { SignDetail, SignStat } from '@/lib/types';

const sectionTitle = 'flex items-center gap-2 text-sm font-bold uppercase tracking-widest';

// Vidéos du sens principal, la vidéo utilisée dans les leçons en premier
function mainVideos(sign: SignDetail): PlayableVideo[] {
  const primary = sign.meanings.find((m) => m.isPrimary);
  if (!primary) {
    return sign.videoUrl ? [{ url: sign.videoUrl, thumbnailUrl: sign.thumbnailUrl, author: null, kind: 'sign' }] : [];
  }
  const videos = toPlayable(primary);
  return [...videos.filter((v) => v.url === sign.videoUrl), ...videos.filter((v) => v.url !== sign.videoUrl)];
}

export default function SignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [sign, setSign] = useState<SignDetail | null>(null);
  const [stat, setStat] = useState<SignStat | null>(null);
  const [selected, setSelected] = useState<PlayableVideo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    signsApi.getBySlug(slug)
      .then((data) => {
        setSign(data);
        setSelected(mainVideos(data)[0] ?? null);
        if (user) revisionApi.getSignStat(data.id).then(setStat).catch(() => {});
      })
      .catch(() => router.push('/dictionnaire'))
      .finally(() => setIsLoading(false));
  }, [slug, router, user]);

  const videos = sign ? mainVideos(sign) : [];
  const variantCount = videos.filter((v) => v.kind === 'sign').length;
  const videoSrc = selected?.url ?? null;

  if (isLoading) {
    return (
      <div className="px-4 py-10 md:px-6 md:py-14">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.4fr_1fr]">
          <Skeleton className="aspect-video" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-14 w-56" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  if (!sign) return null;

  const primary = sign.meanings.find((m) => m.isPrimary);
  const otherMeanings = sign.meanings.filter((m) => !m.isPrimary);
  const definition = primary?.definition ?? sign.definition;
  const total = stat ? stat.correctCount + stat.wrongCount : 0;
  const stats: { value: string | number; label: string; color: ArcadeColor }[] = stat
    ? [
        { value: stat.correctCount, label: 'Bonnes réponses', color: 'green' },
        { value: stat.wrongCount, label: 'Erreurs', color: 'orange' },
        { value: total === 0 ? '—' : `${Math.round((stat.correctCount / total) * 100)} %`, label: 'Réussite', color: 'yellow' },
      ]
    : [];

  return (
    <div className="px-4 py-10 md:px-6 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <ArcadeBackLink href="/dictionnaire">Dictionnaire</ArcadeBackLink>

        <div className="grid items-start gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col gap-3">
            <div className="border-2 border-night bg-white">
              {videoSrc ? (
                <video key={videoSrc} src={videoSrc} controls autoPlay loop muted playsInline className="w-full" />
              ) : sign.gifUrl ? (
                <div className="relative aspect-video">
                  <Image src={sign.gifUrl} alt={sign.word} fill className="object-contain" unoptimized />
                </div>
              ) : sign.thumbnailUrl ? (
                <div className="relative aspect-video">
                  <Image src={sign.thumbnailUrl} alt={sign.word} fill className="object-contain" />
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center bg-chalk">
                  <Hand className="h-24 w-24 text-night/25" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">
                {selected?.kind === 'definition'
                  ? 'Définition signée en LSF'
                  : variantCount > 1 ? `${variantCount} façons de signer ce mot` : 'Le signe'}
              </span>
              {selected?.author && <span className="text-sm text-night/70">Source : {selected.author}</span>}
            </div>

            {videos.length > 1 && <VariantPicker videos={videos} selectedUrl={videoSrc} onSelect={setSelected} />}

            {variantCount > 1 && (
              <p className="text-sm text-night/75">
                Les variantes viennent souvent de régions ou d&apos;usages différents : toutes sont correctes.
                La première est celle utilisée dans les leçons.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <ArcadeTitle as="h1" size="xl" className="[overflow-wrap:anywhere]">{sign.word}</ArcadeTitle>
              <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
                <CutBlock as="span" color="green" cut="sm" className="px-2.5 py-0.5">{sign.categoryName}</CutBlock>
                <span className="flex items-center gap-2">
                  <SegmentMeter value={sign.difficulty || 1} label="Difficulté du signe" />
                  {levelLabels[sign.difficulty || 1] ?? 'Débutant'}
                </span>
              </div>
            </div>

            {definition && (
              <section className="flex flex-col gap-2">
                <h2 className={sectionTitle}>Définition</h2>
                <p className="text-lg leading-relaxed">{definition}</p>
              </section>
            )}

            {sign.tags.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className={sectionTitle}><Tag className="h-4 w-4" aria-hidden="true" /> Mots-clés</h2>
                <ul className="flex flex-wrap gap-2">
                  {sign.tags.map((tag) => <li key={tag} className="bg-chalk px-2.5 py-1 text-sm font-bold">{tag}</li>)}
                </ul>
              </section>
            )}

            {user && (
              <section className="flex flex-col gap-3">
                <h2 className={sectionTitle}>Mes statistiques</h2>
                {stat ? (
                  <div className="flex flex-col gap-4">
                    <dl className="grid grid-cols-3 gap-2">
                      {stats.map(s => (
                        <CutBlock key={s.label} color={s.color} cut="sm" className="flex flex-col-reverse items-center gap-1 px-2 py-4 text-center">
                          <dt className="text-xs font-bold">{s.label}</dt>
                          <dd className="font-title text-3xl font-extrabold italic">{s.value}</dd>
                        </CutBlock>
                      ))}
                    </dl>

                    {stat.nextReviewAt && (
                      <div className="flex items-center gap-4 bg-chalk px-4 py-3">
                        <Brain className="h-6 w-6 shrink-0" aria-hidden="true" />
                        <div className="flex-1">
                          <p className="text-sm">Prochaine révision</p>
                          <p className="font-bold">{new Date(stat.nextReviewAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm">Intervalle</p>
                          <p className="font-bold">{stat.srsInterval} jour{stat.srsInterval > 1 ? 's' : ''}</p>
                        </div>
                      </div>
                    )}

                    {stat.lastAttemptAt && (
                      <p className="flex items-center gap-1 text-sm text-night/75">
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                        Dernière pratique : {new Date(stat.lastAttemptAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="bg-chalk p-4">Jamais pratiqué. Joue un jeu avec ce signe pour voir tes statistiques.</p>
                )}
              </section>
            )}
          </div>
        </div>

        <OtherMeanings word={sign.word} meanings={otherMeanings} hasPrimary={!!primary} />
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { SignMeaning } from '@/lib/types';
import { VariantPicker, VideoPlayer, type PlayableVideo } from './VariantPicker';

export function toPlayable(meaning: SignMeaning): PlayableVideo[] {
  const videos: PlayableVideo[] = meaning.videos.map((v) => ({
    url: v.videoUrl, thumbnailUrl: v.thumbnailUrl, author: v.author, kind: 'sign',
  }));
  if (meaning.definitionVideoUrl) {
    videos.push({ url: meaning.definitionVideoUrl, thumbnailUrl: meaning.definitionThumbnailUrl, author: null, kind: 'definition' });
  }
  return videos;
}

// Un homonyme, replié par défaut : son signe est différent de celui de la fiche
function MeaningItem({ meaning, index }: { meaning: SignMeaning; index: number }) {
  const [open, setOpen] = useState(false);
  const videos = toPlayable(meaning);
  const [selected, setSelected] = useState<PlayableVideo>(videos[0]);

  return (
    <div className="bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 p-4 text-left"
      >
        <span className="cut flex h-9 w-9 shrink-0 items-center justify-center bg-blue font-title font-extrabold text-night [--cut:8px]">
          {index}
        </span>
        <span className="min-w-0 flex-1 font-bold">{meaning.definition ?? 'Sens sans définition'}</span>
        <span className="hidden shrink-0 bg-white px-2 py-0.5 text-sm font-bold sm:inline-flex">
          {meaning.videos.length} signe{meaning.videos.length > 1 ? 's' : ''}
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2.5} />
      </button>

      {open && (
        <div className="grid gap-5 border-t-2 border-night p-4 sm:grid-cols-[minmax(0,18rem)_1fr]">
          <div className="border-2 border-night bg-white">
            <VideoPlayer url={selected.url} />
          </div>
          <div className="flex flex-col gap-3">
            {videos.length > 1 && <VariantPicker videos={videos} selectedUrl={selected.url} onSelect={setSelected} />}
            {selected.author && <p className="text-sm text-night/70">Source : {selected.author}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export function OtherMeanings({ word, meanings, hasPrimary }: { word: string; meanings: SignMeaning[]; hasPrimary: boolean }) {
  if (meanings.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-title text-3xl font-extrabold uppercase italic">
          {hasPrimary ? <>Autres sens de « {word} »</> : <>Les sens de « {word} »</>}
        </h2>
        <p className="text-night/75">
          {hasPrimary
            ? 'Même mot en français, mais un signe différent en LSF : attention à ne pas les confondre.'
            : 'En LSF, chaque sens de ce mot a son propre signe.'}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {meanings.map((m, i) => <MeaningItem key={m.videos[0]?.videoUrl ?? i} meaning={m} index={i + 1} />)}
      </div>
    </section>
  );
}

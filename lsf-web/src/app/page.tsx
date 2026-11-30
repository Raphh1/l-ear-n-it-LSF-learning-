'use client';

import { Watermark } from '@/components/arcade/Watermark';
import { MainMenu } from '@/components/arcade/menu/MainMenu';
import { useHomeMenu } from '@/components/home/useHomeMenu';
import { HomeTiles } from '@/components/home/HomeTiles';

export default function HomePage() {
  const items = useHomeMenu();

  return (
    <div className="flex flex-1 flex-col">
      <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6 md:py-12">
        <Watermark className="-right-10 top-0 text-[12rem] md:-right-24 md:text-[26rem]">LSF</Watermark>
        <h1 className="sr-only">L&apos;ear&apos;n it, apprendre la LSF en jouant</h1>
        <MainMenu items={items} />
        <div className="mt-6 md:mt-8">
          <HomeTiles />
        </div>
      </main>

      <footer className="bg-night px-4 py-6 text-white md:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm">
          <span className="font-title text-lg font-extrabold uppercase italic">L&apos;ear&apos;n it</span>
          <span className="text-white/80">Vidéos de signes : Elix, dictionnaire vivant en LSF.</span>
        </div>
      </footer>
    </div>
  );
}

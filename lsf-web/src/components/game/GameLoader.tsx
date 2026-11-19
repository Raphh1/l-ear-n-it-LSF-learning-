import { CutBlock } from '@/components/arcade/CutBlock';

export function GameLoader({ label = 'Chargement...' }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-4 py-16">
      <div className="flex gap-2" aria-hidden="true">
        <CutBlock color="orange" cut="sm" className="h-6 w-6 animate-pulse motion-reduce:animate-none" />
        <CutBlock color="blue" cut="sm" className="h-6 w-6 animate-pulse [animation-delay:150ms] motion-reduce:animate-none" />
        <CutBlock color="green" cut="sm" className="h-6 w-6 animate-pulse [animation-delay:300ms] motion-reduce:animate-none" />
      </div>
      <p className="font-title text-lg font-extrabold uppercase italic">{label}</p>
    </div>
  );
}

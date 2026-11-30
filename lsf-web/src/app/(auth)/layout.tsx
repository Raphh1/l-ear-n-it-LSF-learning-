import { Library, Target, BookA } from 'lucide-react';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import type { ArcadeColor } from '@/components/arcade/palette';

const features: { icon: typeof Library; title: string; desc: string; color: ArcadeColor }[] = [
  { icon: Library, title: 'Modules structurés', desc: 'Des parcours progressifs adaptés à votre niveau.', color: 'yellow' },
  { icon: Target, title: 'Jeux et quiz', desc: 'Testez vos connaissances et progressez vite.', color: 'orange' },
  { icon: BookA, title: 'Dictionnaire complet', desc: 'Près de 4 000 signes en vidéo.', color: 'green' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center gap-10 px-4 py-10 md:px-6 lg:py-14">
      <CutBlock color="blue" cut="lg" className="hidden w-1/2 flex-col gap-8 self-stretch p-10 lg:flex">
        <CutBlock as="span" color="night" cut="sm" className="w-fit px-3 py-1 font-title text-sm font-extrabold uppercase italic">
          Langue des Signes Française
        </CutBlock>

        <ArcadeTitle as="p" size="xl">Apprends la LSF en jouant</ArcadeTitle>
        <p className="max-w-sm text-lg leading-relaxed">
          Une plateforme interactive pour découvrir et maîtriser la langue des signes, à ton rythme.
        </p>

        <ul className="flex flex-col gap-4">
          {features.map(({ icon: Icon, title, desc, color }) => (
            <li key={title} className="flex items-start gap-4">
              <CutBlock as="span" color={color} cut="sm" className="flex h-11 w-11 shrink-0 items-center justify-center">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </CutBlock>
              <span>
                <span className="block font-title text-lg font-extrabold uppercase italic">{title}</span>
                <span>{desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </CutBlock>

      <div className="flex w-full justify-center lg:w-1/2">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}

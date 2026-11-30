import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <CutBlock color="chalk" cut="lg" className="flex flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <ArcadeTitle as="h1" size="lg">{title}</ArcadeTitle>
        <p className="text-night/75">{subtitle}</p>
      </div>

      {children}

      <p className="border-t-2 border-night pt-4 text-center text-night/80">{footer}</p>
    </CutBlock>
  );
}

import { PageWipe } from '@/components/arcade/PageWipe';

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageWipe />
      {children}
    </>
  );
}

import { cn } from '@/lib/utils';

const sizes = {
  md: 'text-2xl',
  lg: 'text-4xl md:text-5xl',
  xl: 'text-5xl md:text-7xl',
};

interface Props {
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
}

export function ArcadeTitle({ as: Tag = 'h1', size = 'lg', className, children }: Props) {
  return (
    <Tag className={cn('font-title font-extrabold uppercase italic leading-[0.9]', sizes[size], className)}>
      {children}
    </Tag>
  );
}

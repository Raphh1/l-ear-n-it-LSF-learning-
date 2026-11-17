import Link from 'next/link';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
}

const base =
  'inline-flex -skew-x-12 items-center justify-center bg-night px-5 py-2.5 font-title text-lg font-extrabold uppercase text-white ' +
  'transition-transform duration-100 active:translate-y-0.5 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-orange ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0';

// Le conteneur est incliné, le texte est redressé à l'intérieur
export function SkewButton({ href, className, children, type = 'button', ...rest }: Props) {
  const content = <span className="inline-flex skew-x-12 items-center gap-2">{children}</span>;

  if (href) {
    return (
      <Link href={href} className={cn(base, className)}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} className={cn(base, className)} {...rest}>
      {content}
    </button>
  );
}

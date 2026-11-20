import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const ArcadeInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function ArcadeInput({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'w-full border-b-[3px] border-night bg-white px-4 py-3 text-night placeholder:text-night/50',
        'focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-orange',
        className,
      )}
      {...rest}
    />
  );
});

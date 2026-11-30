import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { surfaceClass, type ArcadeColor } from './palette';

const cutSize = {
  sm: '[--cut:10px]',
  md: '[--cut:14px]',
  lg: '[--cut:24px]',
};

interface Props extends HTMLAttributes<HTMLElement> {
  color?: ArcadeColor;
  cut?: keyof typeof cutSize;
  as?: 'div' | 'section' | 'article' | 'li' | 'span';
}

export function CutBlock({ color = 'orange', cut = 'md', as: Tag = 'div', className, children, ...rest }: Props) {
  return (
    <Tag className={cn('cut', cutSize[cut], surfaceClass[color], className)} {...rest}>
      {children}
    </Tag>
  );
}

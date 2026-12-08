import React from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant = 'default' | 'outline' | 'accent' | 'success' | 'warning' | 'destructive';

const badgeVariants: Record<BadgeVariant, string> = {
  default: 'bg-button text-muted border border-transparent',
  outline: 'border border-line text-muted bg-transparent',
  accent: 'border border-accent/30 bg-selected text-accent',
  success: 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400',
  warning: 'border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  destructive: 'border border-red-500/30 bg-red-500/10 text-red-500 dark:text-red-400',
};

export const Badge: React.FC<React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }> = ({
  className,
  variant = 'default',
  ...props
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium leading-tight whitespace-nowrap',
      badgeVariants[variant],
      className,
    )}
    {...props}
  />
);

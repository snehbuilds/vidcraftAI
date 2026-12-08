import React from 'react';
import { cn } from '../../lib/utils';

export const Progress: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { value?: number; indicatorClassName?: string }
> = ({ className, value = 0, indicatorClassName, ...props }) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn('relative h-2 w-full overflow-hidden rounded-full bg-button', className)}
      {...props}
    >
      <div
        className={cn('h-full bg-accent transition-all duration-300', indicatorClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

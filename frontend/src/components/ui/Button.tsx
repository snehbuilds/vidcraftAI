import React from 'react';
import { cn } from '../../lib/utils';

export type ButtonVariant = 'default' | 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const variants: Record<ButtonVariant, string> = {
  default: 'bg-button text-text hover:bg-hover border border-line',
  primary: 'bg-accent text-on-accent hover:bg-accent-hover border border-transparent font-semibold shadow-sm',
  secondary: 'bg-selected text-accent hover:bg-selected/80 border border-accent/30',
  ghost: 'bg-transparent text-muted hover:bg-hover hover:text-text border border-transparent',
  outline: 'bg-transparent text-text hover:bg-hover border border-line',
  destructive: 'bg-red-500/10 text-red-500 dark:text-red-400 hover:bg-red-500/20 border border-red-500/30',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 rounded-md px-3 py-0 text-xs',
  md: 'h-9 rounded-md px-3.5 py-0 text-xs',
  lg: 'h-10 rounded-lg px-4 py-0 text-sm',
  icon: 'h-8 w-8 rounded-md p-0',
};

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }
>(({ className, variant = 'default', size = 'md', type = 'button', children, ...props }, ref) => (
  <button
    ref={ref}
    type={type}
    className={cn(
      'inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap',
      variants[variant],
      sizes[size],
      className,
    )}
    {...props}
  >
    {children}
  </button>
));
Button.displayName = 'Button';

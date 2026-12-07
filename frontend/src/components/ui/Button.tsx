import React from 'react';

export type ButtonVariant = 'default' | 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const variants: Record<ButtonVariant, string> = {
  default: 'bg-button text-text hover:bg-hover border border-line',
  primary: 'bg-accent text-on-accent hover:bg-accent-hover border border-transparent shadow-sm',
  secondary: 'bg-selected text-accent hover:bg-selected border border-accent/30',
  ghost: 'bg-transparent text-muted hover:bg-hover hover:text-text border border-transparent',
  outline: 'bg-transparent text-text hover:bg-hover border border-line',
  destructive: 'bg-red-500/10 text-red-300 hover:bg-red-500/20 border border-red-500/30',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 rounded-md px-3 text-xs',
  md: 'h-9 rounded-md px-3.5 text-xs',
  lg: 'h-10 rounded-lg px-4 text-sm',
  icon: 'h-9 w-9 rounded-md p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }>(
  ({ className = '', variant = 'default', size = 'md', children, ...props }, ref) => (
    <button ref={ref} className={`inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`} {...props}>{children}</button>
  ),
);
Button.displayName = 'Button';


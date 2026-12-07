import React from 'react';
export const Badge: React.FC<React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'outline' | 'accent' }> = ({ className = '', variant = 'default', ...props }) => <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${variant === 'outline' ? 'border border-line text-muted' : variant === 'accent' ? 'border border-accent/30 bg-selected text-accent' : 'bg-button text-muted'} ${className}`} {...props} />;


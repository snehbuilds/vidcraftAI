import React from 'react';

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => <div className={`rounded-xl border border-line bg-panel text-text shadow-sm ${className}`} {...props} />;
export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => <div className={`flex flex-col gap-1.5 p-5 ${className}`} {...props} />;
export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className = '', ...props }) => <h3 className={`text-sm font-semibold tracking-tight ${className}`} {...props} />;
export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className = '', ...props }) => <p className={`text-xs leading-relaxed text-muted ${className}`} {...props} />;
export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', ...props }) => <div className={`p-5 pt-0 ${className}`} {...props} />;


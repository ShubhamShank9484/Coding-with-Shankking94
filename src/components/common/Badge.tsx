import React from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'brand',
  size = 'md',
  children,
  ...props
}) => {
  const variants = {
    brand:
      'bg-brand-light text-brand dark:bg-brand-dark-surface dark:text-brand border border-brand/30',
    success:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40',
    warning:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/40',
    danger:
      'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800/40',
    info:
      'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800/40',
    neutral:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    outline:
      'bg-transparent text-brand border border-brand',
  };

  const sizes = {
    sm: 'text-[11px] font-medium px-2 py-0.5 rounded-full border',
    md: 'text-xs font-semibold px-2.5 py-1 rounded-full border',
  };

  return (
    <span className={cn('inline-flex items-center gap-1 select-none', variants[variant], sizes[size], className)} {...props}>
      {children}
    </span>
  );
};

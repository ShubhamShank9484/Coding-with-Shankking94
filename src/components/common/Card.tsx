import React, { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { useTheme } from '@/hooks/useTheme';
import { CardStyle } from '@/types';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'subtle' | 'interactive' | 'bordered';
  cardStyle?: CardStyle;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', cardStyle, children, ...props }, ref) => {
    let activeCardStyle: CardStyle = 'elevated';
    try {
      const { theme } = useTheme();
      activeCardStyle = cardStyle || theme.cardStyle;
    } catch {
      activeCardStyle = cardStyle || 'elevated';
    }

    // Global card style foundations
    const styleBase: Record<CardStyle, string> = {
      elevated:
        'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md shadow-slate-200/50 dark:shadow-none rounded-xl',
      bordered:
        'bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 shadow-none rounded-xl',
      flat:
        'bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/80 shadow-none rounded-xl',
    };

    // Specific variant overlays
    const variantStyles = {
      default: '',
      subtle: 'bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80',
      interactive:
        'transition-all duration-200 hover:-translate-y-0.5 hover:border-brand hover:shadow-brand cursor-pointer',
      bordered: 'border-2 border-slate-300 dark:border-slate-700',
    };

    return (
      <div
        ref={ref}
        className={cn(styleBase[activeCardStyle], variantStyles[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

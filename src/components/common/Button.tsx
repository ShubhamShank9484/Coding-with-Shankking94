import React, { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { useTheme } from '@/hooks/useTheme';
import { ButtonStyle } from '@/types';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  shape?: ButtonStyle;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      shape,
      isLoading,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    let activeShape: ButtonStyle = 'rounded';
    try {
      const { theme } = useTheme();
      activeShape = shape || theme.buttonStyle;
    } catch {
      activeShape = shape || 'rounded';
    }

    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed select-none active:scale-[0.98]';

    // Shape classes
    const shapeStyles: Record<ButtonStyle, string> = {
      rounded: 'rounded-lg',
      square: 'rounded-sm',
      pill: 'rounded-full',
      outline: 'rounded-lg',
    };

    // Variant classes with dynamic brand accent integration
    const variants = {
      primary:
        activeShape === 'outline'
          ? 'bg-transparent border-2 border-brand text-brand hover:bg-brand hover:text-white shadow-sm focus-visible:ring-brand'
          : 'bg-brand hover:bg-brand-hover text-white shadow-sm focus-visible:ring-brand',
      secondary:
        'bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 focus-visible:ring-slate-400',
      outline:
        'bg-transparent border-2 border-brand text-brand hover:bg-brand hover:text-white focus-visible:ring-brand',
      ghost:
        'text-slate-700 hover:text-brand dark:text-slate-300 dark:hover:text-brand hover:bg-slate-100 dark:hover:bg-slate-800/60 bg-transparent',
      danger:
        'bg-red-600 hover:bg-red-700 text-white shadow-sm focus-visible:ring-red-500',
    };

    const sizes = {
      sm: 'text-xs px-3 py-1.5 gap-1.5',
      md: 'text-sm px-4 py-2 gap-2',
      lg: 'text-base px-6 py-3 gap-2.5 font-semibold',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, shapeStyles[activeShape], variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : leftIcon ? (
          <span className="shrink-0">{leftIcon}</span>
        ) : null}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';

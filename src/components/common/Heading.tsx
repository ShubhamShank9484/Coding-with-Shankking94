import React from 'react';
import { cn } from '@/utils/cn';
import { useTheme } from '@/hooks/useTheme';
import { HeadingStyle } from '@/types';

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  headingStyle?: HeadingStyle;
}

export const Heading: React.FC<HeadingProps> = ({
  as: Component = 'h2',
  headingStyle,
  className,
  children,
  ...props
}) => {
  let activeStyle: HeadingStyle = 'modern';
  try {
    const { theme } = useTheme();
    activeStyle = headingStyle || theme.headingStyle;
  } catch {
    activeStyle = headingStyle || 'modern';
  }

  const styleClasses: Record<HeadingStyle, string> = {
    modern: 'font-sans font-extrabold tracking-tight',
    minimal: 'font-sans font-semibold tracking-normal',
    editorial: 'font-serif font-bold tracking-tight',
  };

  return (
    <Component className={cn(styleClasses[activeStyle], className)} {...props}>
      {children}
    </Component>
  );
};

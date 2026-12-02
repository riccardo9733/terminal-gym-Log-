import * as React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: 'default' | 'sunken' | 'raised';
  selected?: boolean;
}

export function Card({
  elevation = 'default',
  selected = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'font-sans transition-colors duration-100',
        elevation === 'default' && 'rounded-lg border border-border bg-background',
        elevation === 'sunken' && 'rounded-xl bg-muted',
        elevation === 'raised' && 'rounded-lg bg-background shadow-raised',
        selected && 'bg-selected border-2 border-primary text-selected-foreground',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

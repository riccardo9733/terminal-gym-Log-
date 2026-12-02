import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const lozengeVariants = cva(
  'inline-flex items-center h-5 px-1.5 text-xs leading-4 font-semibold font-sans rounded-sm border whitespace-nowrap select-none',
  {
    variants: {
      variant: {
        neutral: 'bg-accent border-border-bold text-foreground',
        info: 'bg-info-bg border-info text-info-text',
        success: 'bg-success-bg border-success text-success-text',
        warning: 'bg-warning-bg border-warning text-warning-text',
        danger: 'bg-danger-bg border-danger text-danger-text',
        discovery: 'bg-discovery-bg border-discovery text-discovery-text',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface LozengeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof lozengeVariants> {}

export function Lozenge({ className, variant, ...props }: LozengeProps) {
  return (
    <span className={cn(lozengeVariants({ variant }), className)} {...props} />
  );
}

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  color?: string;
}

export function Tag({ className, color, style, ...props }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-1.5 py-0.5 text-xs leading-4 font-normal font-sans rounded-sm border bg-transparent text-foreground whitespace-nowrap select-none',
        className
      )}
      style={{
        borderColor: color || 'var(--border-bold)',
        ...style,
      }}
      {...props}
    />
  );
}

export function Count({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center min-w-[1.5rem] px-1 text-xs leading-4 font-medium font-sans rounded-xs bg-accent-pressed text-foreground tabular-nums select-none',
        className
      )}
      {...props}
    />
  );
}

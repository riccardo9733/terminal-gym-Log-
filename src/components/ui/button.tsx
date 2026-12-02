import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-sans text-sm font-medium transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:pointer-events-none disabled:text-disabled disabled:border-accent disabled:bg-transparent select-none cursor-pointer aria-[pressed=true]:bg-selected aria-[pressed=true]:text-selected-foreground aria-[pressed=true]:border-primary',
  {
    variants: {
      variant: {
        default:
          'border border-border bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground active:bg-accent-pressed',
        primary:
          'border border-transparent bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed',
        subtle:
          'border border-transparent bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground active:bg-accent-pressed',
        danger:
          'border border-transparent bg-danger-bold text-white hover:bg-danger-bold-hover',
        warning:
          'border border-transparent bg-warning-bold text-[#292a2e] hover:opacity-90',
        discovery:
          'border border-transparent bg-discovery-bold text-white hover:opacity-90',
      },
      size: {
        default: 'min-h-[2.25rem] px-3 py-1.5 rounded-md text-sm',
        sm: 'min-h-[2rem] px-2.5 py-1 rounded-md text-sm',
        lg: 'min-h-[2.5rem] px-4 py-2 rounded-md text-sm',
        compact: 'min-h-[1.5rem] px-2 py-0.5 rounded-sm text-xs',
        icon: 'h-9 w-9 p-0 rounded-md',
        iconSm: 'h-8 w-8 p-0 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = ({
  className,
  variant,
  size,
  ...props
}: ButtonProps) => {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
};

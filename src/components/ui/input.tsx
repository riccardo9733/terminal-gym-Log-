import * as React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = ({
  className,
  type,
  invalid,
  ...props
}: InputProps) => {
  return (
    <input
      type={type}
      aria-invalid={invalid || undefined}
      className={cn(
        'w-full min-h-[2.25rem] px-2.5 py-1.5 font-sans text-sm leading-5 text-foreground bg-background border border-input rounded-md placeholder:text-subtlest hover:bg-input-hover focus-visible:bg-background focus-visible:border-ring focus-visible:outline-none disabled:bg-accent disabled:text-disabled disabled:cursor-not-allowed aria-[invalid=true]:border-danger transition-colors duration-100',
        className
      )}
      {...props}
    />
  );
};

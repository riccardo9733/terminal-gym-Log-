import * as React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Command = ({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CommandPrimitive>) => (
  <CommandPrimitive
    className={cn(
      'flex h-full w-full flex-col overflow-hidden rounded-lg bg-background text-foreground font-sans border border-border',
      className
    )}
    {...props}
  />
);

export const CommandInput = ({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>) => (
  <div className="flex items-center border-b border-border px-3 bg-background" cmdk-input-wrapper="">
    <Search className="mr-2 h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} aria-hidden="true" />
    <CommandPrimitive.Input
      className={cn(
        'flex h-10 w-full bg-transparent py-2 text-sm text-foreground outline-none placeholder:text-subtlest disabled:cursor-not-allowed disabled:opacity-50 font-sans',
        className
      )}
      {...props}
    />
  </div>
);

export const CommandList = ({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>) => (
  <CommandPrimitive.List
    className={cn('max-h-[300px] overflow-y-auto overflow-x-hidden p-1.5', className)}
    {...props}
  />
);

export const CommandEmpty = ({
  ...props
}: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>) => (
  <CommandPrimitive.Empty className="py-6 text-center text-sm font-sans text-muted-foreground" {...props} />
);

export const CommandGroup = ({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>) => (
  <CommandPrimitive.Group
    className={cn(
      'overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground',
      className
    )}
    {...props}
  />
);

export const CommandItem = ({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>) => (
  <CommandPrimitive.Item
    className={cn(
      'relative flex cursor-pointer select-none items-center rounded-md px-2.5 py-2 text-sm font-sans outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-selected data-[selected=true]:text-selected-foreground data-[disabled=true]:opacity-50 min-h-[44px] transition-colors duration-100',
      className
    )}
    {...props}
  />
);

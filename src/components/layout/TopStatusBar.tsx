import { Dumbbell } from 'lucide-react';
import { UserButton } from '@clerk/react';

export function TopStatusBar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background pt-[env(safe-area-inset-top)] font-sans">
      <div className="flex h-12 items-center justify-between px-4">
        {/* Brand */}
        <div className="flex items-center gap-2 select-none">
          <Dumbbell className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-sm font-semibold text-foreground">
            Gym Log
          </span>
        </div>

        {/* Right controls */}
        <div className="flex items-center">
          <UserButton
            appearance={{
              elements: {
                avatarBox: 'h-7 w-7 rounded-md border border-border',
              },
            }}
          />
        </div>
      </div>
    </header>
  );
}

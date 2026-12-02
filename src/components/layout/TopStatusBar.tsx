import { Cloud, CloudOff, RefreshCw, Sun, Dumbbell, Check } from 'lucide-react';
import { Lozenge } from '../ui/badge';
import { Button } from '../ui/button';
import { SyncState } from '../../hooks/useNetworkSync';
import { UserProfile } from '../../types/workout';
import { UserButton } from '@clerk/react';

interface TopStatusBarProps {
  syncState: SyncState;
  isWakeLocked?: boolean;
  user?: UserProfile | null;
  onOpenAuth?: () => void;
  hasActiveWorkout?: boolean;
  onFinishWorkout?: () => void;
}

export function TopStatusBar({
  syncState,
  isWakeLocked,
  hasActiveWorkout,
  onFinishWorkout,
}: TopStatusBarProps) {
  const { statusBadge, isOnline } = syncState;

  const syncVariant =
    statusBadge.variant === 'synced'
      ? 'success'
      : statusBadge.variant === 'offline'
      ? 'warning'
      : 'neutral';

  const syncLabel = !isOnline
    ? 'Offline'
    : statusBadge.variant === 'synced'
    ? 'Sincronizzato'
    : 'Sincronizzazione';

  const SyncIcon = !isOnline
    ? CloudOff
    : statusBadge.variant === 'synced'
    ? Cloud
    : RefreshCw;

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
        <div className="flex items-center gap-2">
          {isWakeLocked && (
            <Lozenge variant="info" className="hidden min-[360px]:inline-flex gap-1" title="Schermo attivo">
              <Sun className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              <span>Attivo</span>
            </Lozenge>
          )}

          <Lozenge variant={syncVariant} className="gap-1">
            <SyncIcon className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
            <span>{syncLabel}</span>
          </Lozenge>

          {hasActiveWorkout && onFinishWorkout && (
            <Button
              type="button"
              variant="primary"
              size="compact"
              onClick={onFinishWorkout}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Concludi</span>
            </Button>
          )}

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
      </div>
    </header>
  );
}

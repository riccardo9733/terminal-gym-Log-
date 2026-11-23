import { Badge } from '../ui/badge';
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

  // Choose ASCII symbol for sync status
  const syncGlyph = isOnline
    ? statusBadge.variant === 'synced'
      ? '◈'
      : '↻'
    : '⛛';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur-xs pt-[env(safe-area-inset-top)] font-mono">
      <div className="flex h-10 items-center justify-between px-3">
        {/* Left: Terminal Machine Brand */}
        <div className="flex items-center space-x-1.5 select-none">
          <span className="h-2 w-2 rounded-[0px] bg-accent animate-pulse inline-block" />
          <span className="text-xs font-bold tracking-tight text-foreground uppercase">
            // GYM_LOG
          </span>
        </div>

        {/* Right Controls: tmux status pane */}
        <div className="flex items-center space-x-1.5 text-[10px]">
          {/* Wake Lock Status (clean text, no brackets) */}
          {isWakeLocked && (
            <span className="hidden min-[360px]:inline-block bg-secondary/70 border border-border px-1.5 py-0.5 text-foreground font-bold select-none tabular-nums text-[10px]">
              ☀ AWAKE
            </span>
          )}

          {/* Sync Status Badge (clean text, no brackets) */}
          <Badge
            variant={
              statusBadge.variant === 'synced'
                ? 'synced'
                : statusBadge.variant === 'offline'
                ? 'offline'
                : 'default'
            }
            className="tabular-nums"
          >
            {`${syncGlyph} ${statusBadge.label}`}
          </Badge>

          {/* Dedicated Tactical [ FINE ] Action when workout is active */}
          {hasActiveWorkout && onFinishWorkout && (
            <button
              type="button"
              onClick={onFinishWorkout}
              className="h-6 px-2 rounded-[2px] bg-accent text-background font-mono text-[11px] font-black hover:opacity-90 active:scale-95 transition-all select-none tracking-wider"
              title="Termina sessione di allenamento"
            >
              [ FINE ]
            </button>
          )}

          {/* User Button (Clerk or squared fallback) */}
          <div className="flex items-center">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: 'h-6 w-6 border border-border rounded-[2px]',
                },
              }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

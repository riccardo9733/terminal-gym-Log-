import { Activity, History, ClipboardList } from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';

export type NavTab = 'workout' | 'history' | 'routines';

interface BottomDockProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  hasActiveWorkout: boolean;
  elapsedSeconds?: number;
  activeRestSeconds?: number;
}

export function BottomDock({
  currentTab,
  onTabChange,
  hasActiveWorkout,
  elapsedSeconds,
  activeRestSeconds,
}: BottomDockProps) {
  const getWorkoutLabel = () => {
    if (!hasActiveWorkout) return 'Sessione';
    if (activeRestSeconds !== undefined && activeRestSeconds > 0) {
      return `Pausa ${activeRestSeconds}s`;
    }
    if (elapsedSeconds !== undefined && elapsedSeconds > 0) {
      return formatDuration(elapsedSeconds);
    }
    return 'In corso';
  };

  const tabs: { id: NavTab; label: string; icon: typeof Activity }[] = [
    { id: 'workout', label: getWorkoutLabel(), icon: Activity },
    { id: 'history', label: 'Storico', icon: History },
    { id: 'routines', label: 'Schede', icon: ClipboardList },
  ];

  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] font-sans"
    >
      <div
        role="tablist"
        aria-label="Sezioni dell'app"
        className="mx-auto flex h-12 max-w-md items-stretch px-2"
      >
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const Icon = tab.icon;
          const isBackgroundActive = tab.id === 'workout' && hasActiveWorkout && !isActive;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'relative flex-1 flex items-center justify-center gap-1.5 px-2 text-sm font-medium rounded-md transition-colors duration-100 select-none cursor-pointer',
                isActive
                  ? 'text-selected-foreground'
                  : isBackgroundActive
                  ? 'text-info-text hover:bg-accent'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className={cn('truncate', hasActiveWorkout && tab.id === 'workout' && 'tabular-nums font-mono text-xs font-medium')}>
                {tab.label}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-0.5 bg-primary rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

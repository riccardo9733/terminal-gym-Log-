import { MuscleGroup } from '../../types/workout';
import { MUSCLE_GROUPS_IT } from '../../data/default-exercises';
import { MUSCLE_COLORS } from '../ui/muscle-tag';

export interface MuscleDistributionItem {
  muscleGroup: MuscleGroup;
  sets: number;
  percentage?: number;
}

interface MuscleDistributionChartProps {
  items: MuscleDistributionItem[];
  totalSets?: number;
}

export function MuscleDistributionChart({ items, totalSets }: MuscleDistributionChartProps) {
  if (items.length === 0) return null;

  const computedTotal = totalSets ?? items.reduce((acc, item) => acc + item.sets, 0);

  const normalized = items.map((item) => {
    const pct =
      item.percentage !== undefined
        ? item.percentage
        : computedTotal > 0
        ? Math.round((item.sets / computedTotal) * 100)
        : 0;
    const label = MUSCLE_GROUPS_IT[item.muscleGroup] || item.muscleGroup;
    const color = MUSCLE_COLORS[item.muscleGroup] || '#7d818a';
    return { ...item, pct, label, color };
  });

  return (
    <div className="space-y-3">
      {/* Stacked proportional bar */}
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-accent-pressed gap-px"
        role="img"
        aria-label="Distribuzione muscolare proporzionale"
      >
        {normalized.map((item) => (
          <div
            key={item.muscleGroup}
            style={{
              width: `${Math.max(2, item.pct)}%`,
              backgroundColor: item.color,
            }}
            title={`${item.label}: ${item.sets} serie (${item.pct}%)`}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {normalized.map((item) => (
          <div key={item.muscleGroup} className="flex items-center justify-between gap-1.5 min-w-0 text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="text-foreground font-medium truncate">{item.label}</span>
            </div>
            <span className="font-mono text-muted-foreground tabular-nums shrink-0">
              {item.sets} ({item.pct}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

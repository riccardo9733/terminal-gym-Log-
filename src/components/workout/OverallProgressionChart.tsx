import { useState } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { OverallProgressionSummary } from '../../services/statsService';
import { formatDate } from '../../lib/utils';

interface OverallProgressionChartProps {
  summary: OverallProgressionSummary;
}

export function OverallProgressionChart({ summary }: OverallProgressionChartProps) {
  const { points, currentDeltaPercent, trackedExercisesCount } = summary;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (points.length === 0) {
    return null;
  }

  const activeIndex =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < points.length
      ? selectedIndex
      : points.length - 1;
  const activePoint = points[activeIndex];

  const width = 320;
  const height = 112;
  const padX = 10;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const values = points.map((p) => p.avgDeltaPercent);
  const rawMin = Math.min(0, ...values);
  const rawMax = Math.max(0, ...values);
  const span = Math.max(5, rawMax - rawMin);
  const minVal = rawMin - span * 0.1;
  const maxVal = rawMax + span * 0.1;
  const range = maxVal - minVal || 1;

  const getX = (idx: number) =>
    points.length === 1
      ? width / 2
      : padX + (idx / (points.length - 1)) * innerW;

  const getY = (val: number) =>
    padY + (1 - (val - minVal) / range) * innerH;

  const zeroY = getY(0);

  const coords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.avgDeltaPercent),
  }));

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${zeroY.toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1].x.toFixed(1)},${zeroY.toFixed(1)} Z`
      : '';

  const isPositive = currentDeltaPercent > 0;
  const isNegative = currentDeltaPercent < 0;

  const strokeColor = isPositive
    ? 'var(--color-success-text, #22c55e)'
    : isNegative
    ? 'var(--color-danger-text, #ef4444)'
    : 'var(--color-primary, #3b82f6)';

  const TrendIcon = isPositive ? TrendingUp : isNegative ? TrendingDown : Minus;

  return (
    <div className="space-y-2.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base leading-5 font-semibold text-foreground">
            Andamento forza media
          </h2>
          <p className="text-xs text-muted-foreground">
            Media 1RM stimato su {trackedExercisesCount}{' '}
            {trackedExercisesCount === 1 ? 'esercizio' : 'esercizi'} (tutto lo storico)
          </p>
        </div>

        <div
          className={`flex items-center gap-1 font-mono text-sm font-semibold tabular-nums shrink-0 ${
            isPositive
              ? 'text-success-text'
              : isNegative
              ? 'text-danger-text'
              : 'text-muted-foreground'
          }`}
        >
          <TrendIcon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>
            {currentDeltaPercent > 0 ? `+${currentDeltaPercent}%` : `${currentDeltaPercent}%`}
          </span>
        </div>
      </div>

      {/* SVG Line Chart */}
      <div className="rounded-lg border border-border bg-background/60 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-28 overflow-visible"
          role="img"
          aria-label="Grafico andamento forza media nel tempo"
        >
          <defs>
            <linearGradient id="overall-progression-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* 0% Baseline */}
          <line
            x1={padX}
            y1={zeroY}
            x2={width - padX}
            y2={zeroY}
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <text
            x={padX}
            y={Math.max(10, zeroY - 4)}
            fontSize="9"
            fill="currentColor"
            opacity="0.45"
            className="font-mono"
          >
            0%
          </text>

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#overall-progression-fill)" />}

          {/* Trend line */}
          {coords.length > 1 && (
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {/* Interactive points */}
          {coords.map((c, idx) => {
            const isActive = idx === activeIndex;
            return (
              <g
                key={points[idx].sessionId}
                onClick={() => setSelectedIndex(idx)}
                className="cursor-pointer"
              >
                <circle cx={c.x} cy={c.y} r="10" fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isActive ? 4 : 2.25}
                  fill={isActive ? strokeColor : 'var(--color-background, #09090b)'}
                  stroke={strokeColor}
                  strokeWidth={isActive ? 2 : 1.5}
                />
              </g>
            );
          })}
        </svg>

        {/* Selected Point Details + Date Span */}
        <div className="flex items-center justify-between gap-2 pt-1.5 mt-1 border-t border-border/60 text-xs">
          <span className="text-muted-foreground truncate">
            {formatDate(activePoint.date)} · {activePoint.title}
          </span>
          <span
            className={`font-mono font-semibold tabular-nums shrink-0 ${
              activePoint.avgDeltaPercent > 0
                ? 'text-success-text'
                : activePoint.avgDeltaPercent < 0
                ? 'text-danger-text'
                : 'text-muted-foreground'
            }`}
          >
            {activePoint.avgDeltaPercent > 0
              ? `+${activePoint.avgDeltaPercent}%`
              : `${activePoint.avgDeltaPercent}%`}
          </span>
        </div>
      </div>
    </div>
  );
}

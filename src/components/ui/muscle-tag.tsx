import { MuscleGroup } from '../../types/workout';
import { MUSCLE_GROUPS_IT } from '../../data/default-exercises';
import { Tag } from './badge';

/**
 * 8 chart-categorical accent colors from DESIGN.md.
 * Used strictly as decorative category indicators alongside the muscle name.
 */
export const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  chest: '#357DE8',        // Blu
  back: '#82B536',         // Verde
  legs: '#BF63F3',         // Viola
  shoulders: '#F68909',    // Arancione
  arms: '#E2483D',         // Rosso
  core: '#42B2D7',         // Ciano
  conditioning: '#DB2777', // Magenta
  other: '#7D818A',        // Grigio
};

export function MuscleTag({
  muscleGroup,
  className,
}: {
  muscleGroup: MuscleGroup;
  className?: string;
}) {
  const label = MUSCLE_GROUPS_IT[muscleGroup] || muscleGroup;
  const color = MUSCLE_COLORS[muscleGroup] || '#7d818a';

  return (
    <Tag color={color} className={className}>
      {label}
    </Tag>
  );
}

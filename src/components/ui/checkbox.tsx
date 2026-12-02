import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  id?: string;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  checked,
  onCheckedChange,
  id,
  label,
  description,
  disabled = false,
  className,
}: CheckboxProps) {
  const handleToggle = () => {
    if (!disabled && onCheckedChange) {
      onCheckedChange(!checked);
    }
  };

  return (
    <label
      htmlFor={id}
      className={cn(
        'flex items-start gap-3 cursor-pointer select-none',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={handleToggle}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'flex h-4 w-4 items-center justify-center rounded-xs border transition-colors duration-100 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2',
            checked
              ? 'bg-primary border-primary text-primary-foreground'
              : 'bg-background border-input hover:bg-input-hover'
          )}
        >
          {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
        </span>
      </span>
      {(label || description) && (
        <span className="min-w-0 flex-1 pt-0.5">
          {label && (
            <span className="block text-sm leading-5 font-medium text-foreground">
              {label}
            </span>
          )}
          {description && (
            <span className="block text-xs leading-4 text-muted-foreground mt-0.5">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}

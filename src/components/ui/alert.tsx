import * as React from 'react';
import { Info, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  action?: React.ReactNode;
}

const ICONS = {
  info: Info,
  warning: AlertTriangle,
  danger: AlertCircle,
  success: CheckCircle2,
};

const VARIANT_STYLES = {
  info: 'bg-info-bg [&>svg]:text-info',
  warning: 'bg-warning-bg [&>svg]:text-warning',
  danger: 'bg-danger-bg [&>svg]:text-danger',
  success: 'bg-success-bg [&>svg]:text-success',
};

export function Alert({
  variant = 'info',
  title,
  action,
  className,
  children,
  ...props
}: AlertProps) {
  const Icon = ICONS[variant];

  return (
    <div
      role="alert"
      className={cn(
        'grid grid-cols-[auto_1fr] gap-4 p-4 rounded-lg text-foreground font-sans',
        VARIANT_STYLES[variant],
        className
      )}
      {...props}
    >
      <Icon className="h-4 w-4 mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0 space-y-2">
        {title && (
          <h3 className="text-base leading-5 font-semibold text-foreground m-0">
            {title}
          </h3>
        )}
        <div className="text-sm leading-5 text-foreground">{children}</div>
        {action && <div className="pt-1 flex items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}

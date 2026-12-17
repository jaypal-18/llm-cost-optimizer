import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export type ValidationMessageVariant = 'error' | 'warning' | 'info' | 'success';

interface ValidationMessageProps {
  variant?: ValidationMessageVariant;
  title: string;
  description?: string;
  children?: ReactNode;
}

const VARIANT_STYLES: Record<
  ValidationMessageVariant,
  { container: string; title: string; body: string; iconColor: string }
> = {
  error: {
    container: 'border-rose-200 bg-rose-50 text-rose-900',
    title: 'text-rose-950',
    body: 'text-rose-700',
    iconColor: 'text-rose-600',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50 text-amber-950',
    title: 'text-amber-950',
    body: 'text-amber-800',
    iconColor: 'text-amber-600',
  },
  info: {
    container: 'border-slate-200 bg-slate-100/80 text-slate-800',
    title: 'text-slate-900',
    body: 'text-slate-600',
    iconColor: 'text-slate-500',
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    title: 'text-emerald-950',
    body: 'text-emerald-800',
    iconColor: 'text-emerald-600',
  },
};

export function ValidationMessage({
  variant = 'error',
  title,
  description,
  children,
}: ValidationMessageProps) {
  const styles = VARIANT_STYLES[variant];
  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'warning'
        ? AlertTriangle
        : variant === 'success'
          ? CheckCircle2
          : Info;

  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${styles.container}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${styles.iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={`font-semibold ${styles.title}`}>{title}</p>
        {description ? (
          <p className={`mt-0.5 text-xs leading-relaxed ${styles.body}`}>{description}</p>
        ) : null}
        {children}
      </div>
    </div>
  );
}

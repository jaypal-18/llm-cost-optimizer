import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message: string;
  detail?: string;
}

export function LoadingState({ message, detail }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950"
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" aria-hidden="true" />
      <div>
        <p className="font-medium">{message}</p>
        {detail ? <p className="text-xs text-indigo-700">{detail}</p> : null}
      </div>
    </div>
  );
}

import { Plus } from 'lucide-react';

interface AddWorkloadButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

export function AddWorkloadButton({
  onClick,
  disabled = false,
  label = 'Add Another Workload',
}: AddWorkloadButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

import { Layers } from 'lucide-react';
import type {
  WorkloadDraft,
  WorkloadEditableField,
  WorkloadFieldErrors,
} from '../../types/workload';
import { AddWorkloadButton } from './AddWorkloadButton';
import { WorkloadCard } from './WorkloadCard';

interface WorkloadListProps {
  workloads: WorkloadDraft[];
  errorsById: Record<string, WorkloadFieldErrors>;
  maxWorkloads: number;
  onFieldChange: (id: string, field: WorkloadEditableField, value: string) => void;
  onFieldBlur: (id: string) => void;
  onRemove: (id: string) => void;
  onAddEmpty: () => void;
}

export function WorkloadList({
  workloads,
  errorsById,
  maxWorkloads,
  onFieldChange,
  onFieldBlur,
  onRemove,
  onAddEmpty,
}: WorkloadListProps) {
  if (workloads.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Layers className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          No workloads added yet
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          Describe a workload in plain English above or add a workload card manually to begin.
        </p>
        <div className="mt-5 flex justify-center">
          <AddWorkloadButton
            onClick={onAddEmpty}
            disabled={workloads.length >= maxWorkloads}
            label="Add Workload Manually"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {workloads.map((workload, index) => (
        <WorkloadCard
          key={workload.id}
          workload={workload}
          index={index}
          errors={errorsById[workload.id] ?? {}}
          onFieldChange={onFieldChange}
          onFieldBlur={onFieldBlur}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}

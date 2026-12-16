import { useCallback, useEffect, useState } from 'react';
import {
  type WorkloadDraft,
  type WorkloadEditableField,
} from '../types/workload';
import {
  createEmptyWorkload,
  isValidProvider,
  isValidQualityRequirement,
  isValidTaskType,
} from '../utils/workloadOptions';

const STORAGE_KEY = 'llm-cost-optimizer:workloads:v1';
const MAX_WORKLOADS = 25;

function sanitizeStoredWorkload(raw: unknown): WorkloadDraft | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const empty = createEmptyWorkload();

  return {
    id: typeof record.id === 'string' && record.id.length > 0 ? record.id : empty.id,
    name: typeof record.name === 'string' ? record.name : '',
    provider: isValidProvider(record.provider) ? record.provider : '',
    modelIdentifier: typeof record.modelIdentifier === 'string' ? record.modelIdentifier : '',
    monthlyRequests: typeof record.monthlyRequests === 'string' ? record.monthlyRequests : '',
    avgInputTokens: typeof record.avgInputTokens === 'string' ? record.avgInputTokens : '',
    avgOutputTokens: typeof record.avgOutputTokens === 'string' ? record.avgOutputTokens : '',
    taskType: isValidTaskType(record.taskType) ? record.taskType : '',
    qualityRequirement: isValidQualityRequirement(record.qualityRequirement)
      ? record.qualityRequirement
      : '',
    repeatedPromptPrefixPercent:
      typeof record.repeatedPromptPrefixPercent === 'string'
        ? record.repeatedPromptPrefixPercent
        : '0',
    batchEligiblePercent:
      typeof record.batchEligiblePercent === 'string' ? record.batchEligiblePercent : '0',
    optionalMonthlyBillUsd:
      typeof record.optionalMonthlyBillUsd === 'string' ? record.optionalMonthlyBillUsd : '',
  };
}

function loadInitialWorkloads(): WorkloadDraft[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [createEmptyWorkload()];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptyWorkload()];
    }

    const sanitized = parsed
      .map(sanitizeStoredWorkload)
      .filter((item): item is WorkloadDraft => item !== null)
      .slice(0, MAX_WORKLOADS);

    return sanitized.length > 0 ? sanitized : [createEmptyWorkload()];
  } catch {
    return [createEmptyWorkload()];
  }
}

export function useWorkloadSession() {
  const [workloads, setWorkloads] = useState<WorkloadDraft[]>(loadInitialWorkloads);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Ignore sessionStorage quota or privacy-mode errors gracefully.
    }
  }, [workloads]);

  const addWorkload = useCallback(() => {
    setWorkloads((prev) => {
      if (prev.length >= MAX_WORKLOADS) {
        return prev;
      }
      return [...prev, createEmptyWorkload()];
    });
  }, []);

  const removeWorkload = useCallback((id: string) => {
    setWorkloads((prev) => {
      if (prev.length <= 1) {
        return prev;
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const updateWorkloadField = useCallback(
    (id: string, field: WorkloadEditableField, value: string) => {
      setWorkloads((prev) =>
        prev.map((item) => {
          if (item.id !== id) {
            return item;
          }
          return {
            ...item,
            [field]: value,
          } as WorkloadDraft;
        }),
      );
    },
    [],
  );

  const resetWorkloads = useCallback(() => {
    const fresh = [createEmptyWorkload()];
    setWorkloads(fresh);
  }, []);

  return {
    workloads,
    maxWorkloads: MAX_WORKLOADS,
    addWorkload,
    removeWorkload,
    updateWorkloadField,
    resetWorkloads,
  };
}

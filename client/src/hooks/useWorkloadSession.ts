import { useCallback, useEffect, useState } from 'react';
import { MAX_WORKLOADS_PER_SUBMISSION } from '../schemas/workloadSchema';
import {
  type WorkloadDraft,
  type WorkloadEditableField,
} from '../types/workload';
import {
  createEmptyWorkload,
  createWorkloadId,
  isValidProvider,
  isValidQualityRequirement,
  isValidTaskType,
} from '../utils/workloadOptions';

export const WORKLOAD_SESSION_STORAGE_KEY = 'llm-cost-optimizer:workloads:v1';

function sanitizeStringField(value: unknown, fallback = '', maxLength = 200): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  return value.slice(0, maxLength);
}

function sanitizeStoredWorkload(
  raw: unknown,
  seenIds: Set<string>,
): WorkloadDraft | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  let id =
    typeof record.id === 'string' && record.id.trim().length > 0 && record.id.length <= 120
      ? record.id.trim()
      : createWorkloadId();

  if (seenIds.has(id)) {
    id = createWorkloadId();
  }
  seenIds.add(id);

  return {
    id,
    name: sanitizeStringField(record.name, '', 120),
    provider: isValidProvider(record.provider) ? record.provider : '',
    modelIdentifier: sanitizeStringField(record.modelIdentifier, '', 120),
    monthlyRequests: sanitizeStringField(record.monthlyRequests, '', 32),
    avgInputTokens: sanitizeStringField(record.avgInputTokens, '', 32),
    avgOutputTokens: sanitizeStringField(record.avgOutputTokens, '', 32),
    taskType: isValidTaskType(record.taskType) ? record.taskType : '',
    qualityRequirement: isValidQualityRequirement(record.qualityRequirement)
      ? record.qualityRequirement
      : '',
    repeatedPromptPrefixPercent: sanitizeStringField(
      record.repeatedPromptPrefixPercent,
      '0',
      16,
    ),
    batchEligiblePercent: sanitizeStringField(record.batchEligiblePercent, '0', 16),
    optionalMonthlyBillUsd: sanitizeStringField(record.optionalMonthlyBillUsd, '', 32),
  };
}

export function loadWorkloadsFromStorage(storage: Pick<Storage, 'getItem'>): WorkloadDraft[] {
  try {
    const raw = storage.getItem(WORKLOAD_SESSION_STORAGE_KEY);
    if (raw === null) {
      return [createEmptyWorkload()];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [createEmptyWorkload()];
    }

    if (parsed.length === 0) {
      return [];
    }

    const seenIds = new Set<string>();
    const sanitized = parsed
      .map((item) => sanitizeStoredWorkload(item, seenIds))
      .filter((item): item is WorkloadDraft => item !== null)
      .slice(0, MAX_WORKLOADS_PER_SUBMISSION);

    // If stored array had only corrupted non-object entries, recover safely.
    return sanitized.length > 0 ? sanitized : [createEmptyWorkload()];
  } catch {
    return [createEmptyWorkload()];
  }
}

function loadInitialWorkloads(): WorkloadDraft[] {
  return loadWorkloadsFromStorage(window.sessionStorage);
}

export function useWorkloadSession() {
  const [workloads, setWorkloads] = useState<WorkloadDraft[]>(loadInitialWorkloads);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        WORKLOAD_SESSION_STORAGE_KEY,
        JSON.stringify(workloads),
      );
    } catch {
      // Ignore sessionStorage quota or privacy-mode errors gracefully.
    }
  }, [workloads]);

  const addWorkload = useCallback(() => {
    setWorkloads((prev) => {
      if (prev.length >= MAX_WORKLOADS_PER_SUBMISSION) {
        return prev;
      }
      return [...prev, createEmptyWorkload()];
    });
  }, []);

  const addPreparedWorkload = useCallback((draft: WorkloadDraft) => {
    setWorkloads((prev) => {
      if (prev.length >= MAX_WORKLOADS_PER_SUBMISSION) {
        return prev;
      }
      const uniqueId = prev.some((item) => item.id === draft.id)
        ? createWorkloadId()
        : draft.id;
      return [...prev, { ...draft, id: uniqueId }];
    });
  }, []);

  const removeWorkload = useCallback((id: string) => {
    setWorkloads((prev) => prev.filter((item) => item.id !== id));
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
    setWorkloads([createEmptyWorkload()]);
  }, []);

  const clearWorkloads = useCallback(() => {
    setWorkloads([]);
  }, []);

  return {
    workloads,
    maxWorkloads: MAX_WORKLOADS_PER_SUBMISSION,
    addWorkload,
    addPreparedWorkload,
    removeWorkload,
    updateWorkloadField,
    resetWorkloads,
    clearWorkloads,
  };
}

import axios from 'axios';
import type {
  AIStatusResponse,
  AIWorkloadParseResult,
  ValidateWorkloadsSuccessResponse,
  WorkloadDraft,
  WorkloadFieldErrors,
} from '../types/workload';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5000';

interface BackendErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    formError?: string;
    fieldErrors?: Record<string, string>;
    errorsById?: Record<string, WorkloadFieldErrors>;
  };
}

export class WorkloadApiError extends Error {
  public readonly code: string;
  public readonly status: number | undefined;
  public readonly formError: string | undefined;
  public readonly fieldErrors: Record<string, string> | undefined;
  public readonly errorsById: Record<string, WorkloadFieldErrors> | undefined;

  constructor(options: {
    message: string;
    code: string;
    status?: number;
    formError?: string;
    fieldErrors?: Record<string, string>;
    errorsById?: Record<string, WorkloadFieldErrors>;
  }) {
    super(options.message);
    this.name = 'WorkloadApiError';
    this.code = options.code;
    this.status = options.status;
    this.formError = options.formError;
    this.fieldErrors = options.fieldErrors;
    this.errorsById = options.errorsById;
  }
}

function toWorkloadApiError(error: unknown, fallbackMessage: string): WorkloadApiError {
  if (axios.isAxiosError<BackendErrorEnvelope>(error)) {
    const status = error.response?.status;
    const payload = error.response?.data?.error;

    if (payload) {
      return new WorkloadApiError({
        message: payload.message || fallbackMessage,
        code: payload.code || 'API_ERROR',
        status,
        formError: payload.formError,
        fieldErrors: payload.fieldErrors,
        errorsById: payload.errorsById,
      });
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new WorkloadApiError({
        message: 'The request timed out. Please try again.',
        code: 'REQUEST_TIMEOUT',
        status,
      });
    }

    if (!error.response) {
      return new WorkloadApiError({
        message:
          'Unable to reach the backend API server. Verify the server is running and try again.',
        code: 'NETWORK_ERROR',
      });
    }
  }

  return new WorkloadApiError({
    message: fallbackMessage,
    code: 'UNKNOWN_ERROR',
  });
}

export async function getAiStatus(signal?: AbortSignal): Promise<AIStatusResponse> {
  const response = await axios.get<AIStatusResponse>(`${API_BASE_URL}/api/ai/status`, {
    signal,
    timeout: 4000,
  });
  return response.data;
}

export async function parseWorkloadWithAi(
  description: string,
): Promise<AIWorkloadParseResult> {
  try {
    const response = await axios.post<{ data: AIWorkloadParseResult }>(
      `${API_BASE_URL}/api/ai/parse`,
      { description },
      { timeout: 25_000 },
    );
    return response.data.data;
  } catch (error) {
    throw toWorkloadApiError(
      error,
      'Failed to parse workload description. You can add your workload manually below.',
    );
  }
}

export async function validateWorkloadsOnServer(
  workloads: WorkloadDraft[],
): Promise<ValidateWorkloadsSuccessResponse> {
  try {
    const response = await axios.post<ValidateWorkloadsSuccessResponse>(
      `${API_BASE_URL}/api/workloads/validate`,
      { workloads },
      { timeout: 10_000 },
    );
    return response.data;
  } catch (error) {
    throw toWorkloadApiError(
      error,
      'Server validation failed. Please review your workload entries and try again.',
    );
  }
}

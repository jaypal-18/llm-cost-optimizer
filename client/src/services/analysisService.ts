import axios from 'axios';
import type {
  AnalysisOptions,
  FullAnalysisResult,
  PricingCatalogueResponse,
} from '../types/analysis';
import type { WorkloadDraft } from '../types/workload';
import { WorkloadApiError } from './workloadService';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5000';

export function formatUsd(amount: number, decimals = 2): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function formatRatePerMillion(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) {
    return '—';
  }
  if (rate === 0) {
    return '$0.00';
  }
  if (rate < 0.01) {
    return `$${rate.toFixed(4)}`;
  }
  if (rate < 0.1) {
    return `$${rate.toFixed(3)}`;
  }
  return `$${rate.toFixed(2)}`;
}

export async function fetchPricingCatalogue(
  signal?: AbortSignal,
): Promise<PricingCatalogueResponse> {
  const response = await axios.get<PricingCatalogueResponse>(
    `${API_BASE_URL}/api/pricing/catalogue`,
    {
      signal,
      timeout: 8_000,
    },
  );
  return response.data;
}

export async function calculateCostAnalysis(
  workloads: WorkloadDraft[],
  options?: Partial<AnalysisOptions>,
  signal?: AbortSignal,
): Promise<FullAnalysisResult> {
  try {
    const response = await axios.post<{ data: FullAnalysisResult }>(
      `${API_BASE_URL}/api/analysis/calculate`,
      {
        workloads,
        ...(options ? { options } : {}),
      },
      {
        signal,
        timeout: 15_000,
      },
    );
    return response.data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const payload = error.response?.data as
        | {
            error?: {
              code?: string;
              message?: string;
              formError?: string;
              errorsById?: Record<string, Record<string, string>>;
            };
          }
        | undefined;
      if (payload?.error) {
        throw new WorkloadApiError({
          message: payload.error.message || 'Cost analysis request failed.',
          code: payload.error.code || 'ANALYSIS_ERROR',
          status: error.response?.status,
          formError: payload.error.formError,
          errorsById: payload.error.errorsById,
        });
      }
      if (!error.response) {
        throw new WorkloadApiError({
          message:
            'Unable to reach the backend API server. Verify the server is running and try again.',
          code: 'NETWORK_ERROR',
        });
      }
    }
    throw error;
  }
}

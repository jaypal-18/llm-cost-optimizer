import axios from 'axios';

export interface HealthCheckResponse {
  status: string;
  service: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
}

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5000';

export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthCheckResponse> {
  const response = await axios.get<HealthCheckResponse>(`${API_BASE_URL}/api/health`, {
    signal,
    timeout: 4000,
  });
  return response.data;
}

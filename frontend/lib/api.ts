// ──────────────────────────────────────────────────
// lib/api.ts — Dynamic LAN-safe REST API client functions
// ──────────────────────────────────────────────────
import type {
  SensorReading,
  TankConfig,
  StatusResponse,
  NetworkInfoResponse,
  ForecastResponse,
  SitrepResponse,
  ChatResponse,
  AppMode,
} from '@/types';

/** Resolve backend URL dynamically so localhost AND LAN Wi-Fi clients both work without CORS issues. */
export function getApiBase(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:8080`;
  }
  return 'http://localhost:8080';
}

interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

async function unwrap<T>(res: Response): Promise<T> {
  const json: APIResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error || `HTTP ${res.status}`);
  }
  return json.data as T;
}

export async function fetchStatus(): Promise<StatusResponse | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/status`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<StatusResponse>(res);
  } catch (err) {
    console.error('[api] fetchStatus error:', err);
    return null;
  }
}

export async function fetchNetworkInfo(): Promise<NetworkInfoResponse | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/network-info`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<NetworkInfoResponse>(res);
  } catch (err) {
    console.error('[api] fetchNetworkInfo error:', err);
    return null;
  }
}

export async function switchOperatingMode(mode: AppMode): Promise<StatusResponse | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<StatusResponse>(res);
  } catch (err) {
    console.error('[api] switchOperatingMode error:', err);
    return null;
  }
}

export async function fetchLatestReading(): Promise<SensorReading | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/readings/latest`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<SensorReading>(res);
  } catch (err) {
    console.error('[api] fetchLatestReading error:', err);
    return null;
  }
}

export async function fetchHistory(
  limit = 50,
  offset = 0,
): Promise<SensorReading[]> {
  try {
    const url = `${getApiBase()}/api/readings?limit=${limit}&offset=${offset}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await unwrap<SensorReading[]>(res);
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('[api] fetchHistory error:', err);
    return [];
  }
}

export async function fetchConfig(): Promise<TankConfig | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/config`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<TankConfig>(res);
  } catch (err) {
    console.error('[api] fetchConfig error:', err);
    return null;
  }
}

export async function updateConfig(config: TankConfig): Promise<TankConfig> {
  const res = await fetchWithTimeout(
    `${getApiBase()}/api/config`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    },
    10000,
  );
  if (!res.ok) {
    const text = await res.text().catch(() => `HTTP ${res.status}`);
    throw new Error(text || `HTTP ${res.status}`);
  }
  return await unwrap<TankConfig>(res);
}

export async function fetchForecast(): Promise<ForecastResponse | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/forecast`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<ForecastResponse>(res);
  } catch (err) {
    console.error('[api] fetchForecast error:', err);
    return null;
  }
}

export async function generateSitrep(
  operatorNote = '',
): Promise<SitrepResponse | null> {
  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/sitrep`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operatorNote }),
      },
      12000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<SitrepResponse>(res);
  } catch (err) {
    console.error('[api] generateSitrep error:', err);
    return null;
  }
}

export async function askFloodChat(
  question: string,
): Promise<ChatResponse | null> {
  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/chat`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      },
      12000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await unwrap<ChatResponse>(res);
  } catch (err) {
    console.error('[api] askFloodChat error:', err);
    return null;
  }
}

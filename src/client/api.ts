import type { EquipResponse, InitResponse, LeaderboardResponse, PurchaseResponse, StartRunResponse, SubmitRunResponse } from '../shared/api';
import type { EquipRequest, PurchaseRequest, StartRunRequest, SubmitRunRequest } from '../shared/api';
import { guestRequestHeaders } from './guestSession';

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  for (const [key, value] of Object.entries(guestRequestHeaders())) {
    headers.set(key, value);
  }
  return fetch(input, { ...init, headers });
}

export async function apiInit(): Promise<InitResponse> {
  const response = await apiFetch('/api/init');
  return parseJson<InitResponse>(response);
}

export async function apiStartRun(body: StartRunRequest): Promise<StartRunResponse> {
  const response = await apiFetch('/api/run/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<StartRunResponse>(response);
}

export async function apiSubmitRun(body: SubmitRunRequest): Promise<SubmitRunResponse> {
  const response = await apiFetch('/api/run/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<SubmitRunResponse>(response);
}

export async function apiPurchase(body: PurchaseRequest): Promise<PurchaseResponse> {
  const response = await apiFetch('/api/shop/purchase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<PurchaseResponse>(response);
}

export async function apiEquip(body: EquipRequest): Promise<EquipResponse> {
  const response = await apiFetch('/api/shop/equip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<EquipResponse>(response);
}

export async function apiLeaderboard(date?: string): Promise<LeaderboardResponse> {
  const path = date ? `/api/leaderboard/${date}` : '/api/leaderboard';
  const response = await apiFetch(path);
  return parseJson<LeaderboardResponse>(response);
}

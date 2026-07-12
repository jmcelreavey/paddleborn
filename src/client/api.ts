import type { EquipResponse, InitResponse, LeaderboardResponse, PurchaseResponse, StartRunResponse, SubmitRunResponse } from '../shared/api';
import type { EquipRequest, PurchaseRequest, StartRunRequest, SubmitRunRequest } from '../shared/api';

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function apiInit(): Promise<InitResponse> {
  const response = await fetch('/api/init');
  return parseJson<InitResponse>(response);
}

export async function apiStartRun(body: StartRunRequest): Promise<StartRunResponse> {
  const response = await fetch('/api/run/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<StartRunResponse>(response);
}

export async function apiSubmitRun(body: SubmitRunRequest): Promise<SubmitRunResponse> {
  const response = await fetch('/api/run/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<SubmitRunResponse>(response);
}

export async function apiPurchase(body: PurchaseRequest): Promise<PurchaseResponse> {
  const response = await fetch('/api/shop/purchase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<PurchaseResponse>(response);
}

export async function apiEquip(body: EquipRequest): Promise<EquipResponse> {
  const response = await fetch('/api/shop/equip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parseJson<EquipResponse>(response);
}

export async function apiLeaderboard(date?: string): Promise<LeaderboardResponse> {
  const path = date ? `/api/leaderboard/${date}` : '/api/leaderboard';
  const response = await fetch(path);
  return parseJson<LeaderboardResponse>(response);
}

type ClaimStore = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string, options?: { nx?: boolean; expiration?: Date }): Promise<string>;
};

export type RunClaim =
  | { state: 'claimed' }
  | { state: 'settled'; receipt: string }
  | { state: 'pending' };

export async function claimRun(store: ClaimStore, claimKey: string, receiptKey: string, expiresAt: Date): Promise<RunClaim> {
  const existingReceipt = await store.get(receiptKey);
  if (existingReceipt) return { state: 'settled', receipt: existingReceipt };
  const claim = await store.set(claimKey, 'pending', { nx: true, expiration: expiresAt });
  if (claim === 'OK') return { state: 'claimed' };
  const settledReceipt = await store.get(receiptKey);
  return settledReceipt ? { state: 'settled', receipt: settledReceipt } : { state: 'pending' };
}

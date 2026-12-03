import { useEffect, useState } from "react";
import type { Coin } from "./mock";

export type CheckStatus = "ok" | "warn" | "fail";
export type RiskCheck = { label: string; status: CheckStatus; detail: string };
export type Rating = "low" | "caution" | "high";

/** Exactly what GET /api/token/:address returns. Fields the server can't read come back as null. */
export type TokenReport = {
  address: string;
  chain: string;
  chainId: number;
  name: string | null;
  symbol: string | null;
  decimals: number | null;
  totalSupply: string | null;
  totalSupplyFormatted: string | null;
  owner: string | null;
  hasCode: boolean;
  canMint: boolean | null;
  score: number;
  rating: Rating;
  launchpad: string | null;
  ageHours: number | null;
  liquidityUsd: number | null;
  holders: number | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  buyTax: number | null;
  sellTax: number | null;
  checks: RiskCheck[];
};

export type Position = { address: string; side: "long" | "short"; sizeUsd: number; leverage: number; entry: number; liq: number | null; pnlUsd: number };
export type PositionsResult = { coin: Coin; price: number; scanned: number; updatedAt: number; positions: Position[] };

const TOKEN_ERRORS: Record<string, string> = {
  invalid_address: "That isn't a valid contract address.",
  rpc_unavailable: "The Elysium RPC isn't answering right now. Try again in a moment.",
  rate_limited: "Too many checks in a minute. Try again shortly.",
};

const pending = new Map<string, Promise<unknown>>();

async function getJson<T>(path: string, errors: Record<string, string> = {}): Promise<T> {
  const res = await fetch(path, { signal: AbortSignal.timeout(120_000) });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(errors[body.error ?? ""] ?? "The data server couldn't answer. Try again in a moment.");
  return body;
}

function shared<T>(path: string, errors?: Record<string, string>): Promise<T> {
  let p = pending.get(path) as Promise<T> | undefined;
  if (!p) {
    p = getJson<T>(path, errors);
    pending.set(path, p);
    p.catch(() => undefined).finally(() => window.setTimeout(() => pending.delete(path), 30_000));
  }
  return p;
}

export const fetchToken = (address: string) => shared<TokenReport>(`/api/token/${address.toLowerCase()}`, TOKEN_ERRORS);
export const fetchPositions = (coin: Coin, limit: number) => shared<PositionsResult>(`/api/positions/${coin}?limit=${limit}`);

export type Resource<T> = { data: T | null; error: string | null; loading: boolean };

/** Uses `initial` when the caller already has the data (for example, from a chat tool result). */
export function useResource<T>(key: string | null, load: () => Promise<T>, initial?: T): Resource<T> {
  const [state, setState] = useState<Resource<T> & { key: string | null }>({ key, data: initial ?? null, error: null, loading: !initial && key !== null });
  useEffect(() => {
    if (initial || key === null) return;
    let live = true;
    setState({ key, data: null, error: null, loading: true });
    load().then(
      (data) => live && setState({ key, data, error: null, loading: false }),
      (error: Error) => live && setState({ key, data: null, error: error.message, loading: false }),
    );
    return () => {
      live = false;
    };
    // `load` is derived from `key`; re-running on its identity would refetch every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, initial]);
  return initial ? { data: initial, error: null, loading: false } : state;
}

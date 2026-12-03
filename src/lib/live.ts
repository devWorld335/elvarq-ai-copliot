import { useSyncExternalStore } from "react";
import { COINS, MARKETS, fundingHistory, priceSeries, type Coin, type Market } from "./mock";

export type LiveStatus = "connecting" | "live" | "offline";

type Snapshot = {
  status: LiveStatus;
  updatedAt: number | null;
  markets: Record<Coin, Market>;
  funding: Partial<Record<Coin, number[]>>;
  prices: Partial<Record<Coin, number[]>>;
  /** Token contract address from the backend. null until the backend publishes one. */
  ca: string | null;
};

const MARKETS_EVERY = 5_000;
const PRICES_EVERY = 30_000;
const FUNDING_EVERY = 60_000;
const CA_EVERY = 5_000;

let snapshot: Snapshot = { status: "connecting", updatedAt: null, markets: MARKETS, funding: {}, prices: {}, ca: null };
const listeners = new Set<() => void>();

function update(patch: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Re-renders the caller whenever live data changes. */
export function useLive(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot);
}

/** The token contract address published by the backend, or null until there is one. */
export function useCa(): string | null {
  return useLive().ca;
}

export const isLive = () => snapshot.status === "live";

export const getMarket = (coin: Coin): Market => snapshot.markets[coin];

/** Hourly funding in percent, oldest first. Falls back to demo data until the API answers. */
export function getFunding(coin: Coin, hours = 48): number[] {
  const live = snapshot.funding[coin];
  return live && live.length > 0 ? live.slice(-hours) : fundingHistory(coin, hours);
}

/** 15-minute closes over 24 hours, oldest first. */
export function getPrices(coin: Coin): number[] {
  const live = snapshot.prices[coin];
  return live && live.length > 1 ? live : priceSeries(coin);
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return (await res.json()) as T;
}

async function refreshMarkets() {
  try {
    const data = await getJson<{ updatedAt: number; markets: Record<Coin, Market> }>("/api/markets");
    update({ status: "live", updatedAt: data.updatedAt, markets: data.markets });
  } catch {
    update({ status: "offline" });
  }
}

async function refreshCa() {
  try {
    const data = await getJson<{ ca: string | null }>("/api/ca");
    const ca = data.ca && /^0x[0-9a-fA-F]{40}$/.test(data.ca) ? data.ca : null;
    if (ca !== snapshot.ca) update({ ca });
  } catch {
    // Keep showing the last known address if the backend is briefly unreachable.
  }
}

async function refreshSeries(kind: "funding" | "prices") {
  const results = await Promise.allSettled(
    COINS.map((coin) =>
      kind === "funding"
        ? getJson<{ hourly: number[] }>(`/api/funding/${coin}?hours=48`).then((d) => [coin, d.hourly] as const)
        : getJson<{ closes: number[] }>(`/api/prices/${coin}?points=96`).then((d) => [coin, d.closes] as const),
    ),
  );
  const next = { ...snapshot[kind] };
  for (const r of results) if (r.status === "fulfilled") next[r.value[0]] = r.value[1];
  update({ [kind]: next });
}

let started = false;

/** Starts polling once per page; pauses while the tab is hidden. */
export function startLive() {
  if (started || typeof window === "undefined") return;
  started = true;

  const jobs: [() => Promise<void>, number][] = [
    [refreshMarkets, MARKETS_EVERY],
    [refreshCa, CA_EVERY],
    [() => refreshSeries("prices"), PRICES_EVERY],
    [() => refreshSeries("funding"), FUNDING_EVERY],
  ];
  const lastRun = jobs.map(() => 0);

  const tick = () => {
    if (document.hidden) return;
    const now = Date.now();
    jobs.forEach(([run, every], i) => {
      if (now - lastRun[i] >= every) {
        lastRun[i] = now;
        void run();
      }
    });
  };

  tick();
  window.setInterval(tick, 1000);
  document.addEventListener("visibilitychange", tick);
}

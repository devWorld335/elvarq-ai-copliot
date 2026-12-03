export type Coin = "ETH" | "BTC" | "HYPE" | "SOL";

export const COINS: Coin[] = ["ETH", "BTC", "HYPE", "SOL"];

export type Market = {
  coin: Coin;
  name: string;
  price: number;
  change24h: number;
  fundingHourly: number;
  openInterest: number;
  volume24h: number;
  maxLeverage: number;
};

/** Placeholder markets shown only until the first /api/markets response, or while the server is unreachable. */
export const MARKETS: Record<Coin, Market> = {
  ETH: { coin: "ETH", name: "Ethereum", price: 3412.6, change24h: -2.14, fundingHourly: -0.0021, openInterest: 1.82e9, volume24h: 4.61e9, maxLeverage: 25 },
  BTC: { coin: "BTC", name: "Bitcoin", price: 96240, change24h: 0.87, fundingHourly: 0.0013, openInterest: 3.94e9, volume24h: 7.2e9, maxLeverage: 40 },
  HYPE: { coin: "HYPE", name: "Hyperliquid", price: 41.82, change24h: 5.36, fundingHourly: 0.0047, openInterest: 6.1e8, volume24h: 1.3e9, maxLeverage: 10 },
  SOL: { coin: "SOL", name: "Solana", price: 182.35, change24h: -0.62, fundingHourly: 0.0006, openInterest: 7.4e8, volume24h: 1.9e9, maxLeverage: 20 },
};

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function fundingHistory(coin: Coin, hours = 48): number[] {
  const next = rng(seedOf(`funding:${coin}`));
  const end = MARKETS[coin].fundingHourly;
  const start = end + (end < 0 ? 0.0062 : -0.0018);
  const raw: number[] = [];
  let v = start;
  for (let i = 0; i < hours; i++) {
    v += (next() - 0.5) * 0.0011 + (end - start) / hours;
    raw.push(v);
  }
  const drift = end - raw[raw.length - 1];
  return raw.map((x, i) => x + drift * (i / (hours - 1)));
}

export function priceSeries(coin: Coin, points = 96): number[] {
  const next = rng(seedOf(`price:${coin}`));
  const m = MARKETS[coin];
  let v = m.price / (1 + m.change24h / 100);
  const raw: number[] = [];
  for (let i = 0; i < points; i++) {
    v *= 1 + (next() - 0.5) * 0.0055;
    raw.push(v);
  }
  const k = m.price / raw[raw.length - 1];
  return raw.map((x, i) => x * (1 + (k - 1) * (i / (points - 1))));
}

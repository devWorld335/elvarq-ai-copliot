const MINUS = "\u2212";

const fixed = (digits: number) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const compactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

export function price(n: number): string {
  const abs = Math.abs(n);
  const digits = abs >= 100 ? 2 : abs >= 1 ? 3 : 5;
  return `${n < 0 ? MINUS : ""}${fixed(digits).format(abs)}`;
}

export function compact(n: number): string {
  return compactFmt.format(n);
}

export function usd(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? MINUS : "";
  if (abs >= 1_000_000) return `${sign}$${compact(abs)}`;
  if (abs >= 1000) return `${sign}$${fixed(0).format(abs)}`;
  if (abs >= 1 || abs === 0) return `${sign}$${fixed(2).format(abs)}`;
  return `${sign}$${abs.toFixed(4)}`;
}

/** Per-answer amounts are fractions of a cent, so keep enough digits to read them exactly. */
export function usdFine(n: number): string {
  if (n === 0) return "$0";
  return Math.abs(n) < 0.01 ? `${n < 0 ? MINUS : ""}$${Math.abs(n).toFixed(6)}` : usd(n);
}

export function pct(n: number, digits = 2): string {
  const sign = n > 0 ? "+" : n < 0 ? MINUS : "";
  return `${sign}${Math.abs(n).toFixed(digits)}%`;
}

export function count(n: number): string {
  return fixed(0).format(n);
}

export function shortAddr(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function shortHash(hash: string): string {
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

export function duration(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export function age(hours: number): string {
  if (hours < 1) return "under an hour";
  if (hours < 48) return `${Math.round(hours)}h`;
  return `${Math.round(hours / 24)}d`;
}

export function clock(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

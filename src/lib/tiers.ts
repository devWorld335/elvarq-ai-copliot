import { useEffect, useState } from "react";
import { fetchToken } from "./onchain";
import { useCa } from "./live";
import { count } from "./format";

/** What one answer costs a paid user: provider cost, plus the markup, minus the tier discount. */
export const payMultiplier = (markupPct: number, discountPct: number) => (1 + markupPct / 100) * (1 - discountPct / 100);

export const paidPrice = (costUsd: number, markupPct: number, discountPct: number) => costUsd * payMultiplier(markupPct, discountPct);

/** "10,000 ELQ" */
export const elq = (amount: number, symbol = "ELQ") => `${count(Math.round(amount))} ${symbol}`;

/** Tier colours. The free tier stays neutral so paid tiers read as a step up. */
export const TIER_STYLE: Record<string, string> = {
  base: "border-line-2 text-muted",
  holder: "border-accent/35 bg-accent/10 text-accent-2",
  pro: "border-[#f5c76a]/40 bg-[#f5c76a]/10 text-[#f5c76a]",
};

export const tierStyle = (id: string | undefined) => TIER_STYLE[id ?? "base"] ?? TIER_STYLE.base;

export type TokenStatus = "unknown" | "pending" | "live";

/** Whether anything is deployed at the contract address yet. Tiers only apply once it is. Checks once per address. */
export function useTokenStatus(enabled = true): TokenStatus {
  const ca = useCa();
  const [result, setResult] = useState<{ ca: string; status: TokenStatus } | null>(null);

  useEffect(() => {
    if (!enabled || !ca) return;
    let cancelled = false;
    fetchToken(ca)
      .then((report) => !cancelled && setResult({ ca, status: report.hasCode ? "live" : "pending" }))
      .catch(() => !cancelled && setResult({ ca, status: "unknown" }));
    return () => {
      cancelled = true;
    };
  }, [ca, enabled]);

  return result && result.ca === ca ? result.status : "unknown";
}

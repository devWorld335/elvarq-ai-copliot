import { Gem } from "lucide-react";
import type { Allowance, Tier } from "../lib/assistant";
import { elq, tierStyle } from "../lib/tiers";

export function TierBadge({ tier, className = "", icon = false }: { tier: Pick<Tier, "id" | "name"> | null | undefined; className?: string; icon?: boolean }) {
  if (!tier) return null;
  return (
    <span className={`inline-flex h-5 items-center gap-1 rounded-full border px-2 text-[11px] font-medium whitespace-nowrap ${tierStyle(tier.id)} ${className}`}>
      {icon && <Gem className="size-3" />}
      {tier.name}
    </span>
  );
}

/** Holding versus the next tier's threshold. Signed-out visitors see what the next step would be instead. */
export function TierProgress({ allowance, signedIn }: { allowance: Allowance; signedIn: boolean }) {
  const { tier, nextTier, holding } = allowance;
  const symbol = holding.symbol;
  const balance = holding.balance ?? 0;
  const known = signedIn && holding.balance !== null;

  if (!nextTier) {
    return (
      <p className="text-[12px] leading-relaxed text-muted">
        {tier ? `You're on the top tier.` : "Sign in to see your tier."}
        {known && ` Holding ${elq(balance, symbol)}.`}
      </p>
    );
  }

  const share = known ? Math.min(1, balance / Math.max(1, nextTier.minElq)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[12px]">
        <span className="text-muted">{known ? `Holding ${elq(balance, symbol)}` : signedIn ? `No ${symbol} balance yet` : "Sign in to see your balance"}</span>
        <span className="num font-mono text-faint">{elq(nextTier.minElq, symbol)} for {nextTier.name}</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Progress to ${nextTier.name}`}
        aria-valuemin={0}
        aria-valuemax={nextTier.minElq}
        aria-valuenow={Math.min(balance, nextTier.minElq)}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-3"
      >
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${share * 100}%` }} />
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-faint">
        {nextTier.name}: {nextTier.freePrompts} free answers a day, {nextTier.discountPct}% off paid answers{nextTier.premiumModels ? ", premium models" : ""}.
      </p>
    </div>
  );
}

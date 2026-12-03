import { useEffect } from "react";
import { Check, Clock, Wallet, X } from "lucide-react";
import { Badge, Button, CopyButton, IconButton } from "./ui";
import { TierBadge, TierProgress } from "./Tier";
import { BRAND } from "../lib/brand";
import { signIn, useAccount } from "../lib/account";
import { useAllowance, type Tier } from "../lib/assistant";
import { useCa } from "../lib/live";
import { elq, payMultiplier, useTokenStatus } from "../lib/tiers";
import { shortAddr } from "../lib/format";

export function TiersDialog({ onClose, onTopUp }: { onClose: () => void; onTopUp: () => void }) {
  const allowance = useAllowance();
  const { status } = useAccount();
  const ca = useCa();
  const token = useTokenStatus();
  const signedIn = status === "signed_in";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const symbol = allowance?.holding.symbol ?? BRAND.ticker;

  return (
    <div className="backdrop-in fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-[8vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`$${symbol} tiers`}
        onMouseDown={(e) => e.stopPropagation()}
        className="scale-in relative w-full max-w-lg overflow-hidden rounded-[14px] border border-white/10 bg-panel/95 shadow-2xl shadow-black/70"
      >
        <div aria-hidden="true" className="cta-beam !h-40 !w-72 !-ml-36 opacity-70" />
        <header className="relative flex items-center justify-between border-b border-white/8 py-2 pr-2 pl-4">
          <h2 className="label">${symbol} holder tiers</h2>
          <IconButton label="Close" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </header>

        <div className="relative space-y-4 p-4 text-sm">
          {!allowance ? (
            <p className="text-muted">Loading tiers…</p>
          ) : (
            <>
              <div className="glass space-y-3 rounded-lg p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-faint">Your tier</span>
                    <TierBadge tier={allowance.tier} icon />
                  </div>
                  {!signedIn && (
                    <Button size="sm" variant="light" onClick={() => void signIn()} disabled={status === "signing_in" || status === "checking"}>
                      <Wallet className="size-3.5" />
                      {status === "signing_in" ? "Check wallet…" : "Sign in"}
                    </Button>
                  )}
                </div>
                <TierProgress allowance={allowance} signedIn={signedIn} />
              </div>

              {token === "pending" && (
                <div className="flex gap-2.5 rounded-lg border border-warn/25 bg-warn/[0.06] p-3 text-xs leading-relaxed text-warn">
                  <Clock className="mt-0.5 size-3.5 shrink-0" />
                  ${symbol} isn't deployed yet, so every wallet is on the first tier for now. Tiers switch on by themselves once the token is live.
                </div>
              )}

              <ul className="space-y-2" aria-label="Tiers">
                {allowance.tiers.map((t) => (
                  <TierRow key={t.id} tier={t} current={t.id === allowance.tier?.id} markupPct={allowance.markupPct} symbol={symbol} />
                ))}
              </ul>

              <p className="text-xs leading-relaxed text-faint">
                A paid answer costs the provider's price plus a {allowance.markupPct}% markup, minus your tier discount. Free answers are used first. The receipt shows both the provider's cost and what you were charged.
              </p>

              {ca && (
                <div className="flex items-center gap-2 glass rounded-lg px-3 py-2 font-mono text-xs">
                  <span className="text-faint">CA</span>
                  <span className="min-w-0 flex-1 truncate" title={ca}>
                    {shortAddr(ca)}
                  </span>
                  <Badge tone={token === "live" ? "up" : token === "pending" ? "warn" : "neutral"}>{token === "live" ? "Live" : token === "pending" ? "Not deployed" : "Checking"}</Badge>
                  <CopyButton value={ca} label="Copy contract address" />
                </div>
              )}

              <div className="flex gap-2">
                {signedIn && (
                  <Button variant="light" className="flex-1" onClick={() => {
                    onClose();
                    onTopUp();
                  }}>
                    Top up balance
                  </Button>
                )}
                <Button variant="secondary" className="flex-1" onClick={onClose}>
                  Close
                </Button>
              </div>
              <p className="text-center text-[11px] text-faint">Hold it in the wallet you sign in with. No staking, no lock-up.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function TierRow({ tier, current, markupPct, symbol }: { tier: Tier; current: boolean; markupPct: number; symbol: string }) {
  const multiplier = payMultiplier(markupPct, tier.discountPct);
  return (
    <li className={`rounded-lg border p-3 transition-colors ${current ? "border-accent/45 bg-accent/[0.06]" : "border-line bg-panel/60"}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TierBadge tier={tier} />
          {current && <span className="text-[11px] text-accent-2">Current</span>}
        </div>
        <span className="num font-mono text-xs text-muted">{tier.minElq === 0 ? "No holding needed" : `${elq(tier.minElq, symbol)}+`}</span>
      </div>
      <dl className="mt-2.5 grid grid-cols-3 gap-3 text-xs">
        <div>
          <dt className="text-faint">Free a day</dt>
          <dd className="num mt-0.5 font-mono text-fg">{tier.freePrompts}</dd>
        </div>
        <div>
          <dt className="text-faint">Paid price</dt>
          <dd className="num mt-0.5 font-mono text-fg" title={`Provider cost × ${multiplier.toFixed(2)}`}>
            {tier.discountPct > 0 ? `${tier.discountPct}% off` : "Standard"}
          </dd>
        </div>
        <div>
          <dt className="text-faint">Premium models</dt>
          <dd className="mt-0.5 text-fg">{tier.premiumModels ? <Check className="size-3.5 text-up" aria-label="Included" /> : <span className="text-faint">No</span>}</dd>
        </div>
      </dl>
    </li>
  );
}

import { useEffect, useState } from "react";
import { ArrowUpRight, Clock, Wallet, X } from "lucide-react";
import { Badge, Button, CopyButton, IconButton } from "./ui";
import { BRAND } from "../lib/brand";
import { getDepositInfo, refreshAccount, sendHype, signIn, useAccount, type DepositInfo } from "../lib/account";
import { shortAddr, usd, usdFine } from "../lib/format";
import { useAllowance } from "../lib/assistant";
import { estimateCost, useModels } from "../lib/models";
import { paidPrice } from "../lib/tiers";
import { TierBadge } from "./Tier";

export function TopUpDialog({ onClose }: { onClose: () => void }) {
  const { status, account, error } = useAccount();
  const allowance = useAllowance();
  const models = useModels();
  // The cheapest non-premium model, since that's what most answers cost.
  const cheapest = models.filter((m) => !m.premium).sort((a, b) => estimateCost(a, "") - estimateCost(b, ""))[0];
  const typicalAnswer = cheapest && allowance ? paidPrice(estimateCost(cheapest, ""), allowance.markupPct, allowance.discountPct) : 0;
  const [info, setInfo] = useState<DepositInfo | null | undefined>(undefined);
  const [amount, setAmount] = useState("1");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    void getDepositInfo().then(setInfo);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!sent) return;
    const t = window.setInterval(() => void refreshAccount(), 10_000);
    return () => window.clearInterval(t);
  }, [sent]);

  const send = async () => {
    if (!info?.vault) return;
    setSending(true);
    setSendError(null);
    try {
      setSent(await sendHype(info.vault, info.chainId, amount));
    } catch (e) {
      const err = e as { code?: number; message?: string };
      setSendError(err.code === 4001 ? "Transaction was declined." : err.code === 4902 ? `Add ${BRAND.chain} (chain ${info.chainId}) to your wallet first.` : "Couldn't send the transaction.");
    } finally {
      setSending(false);
    }
  };

  const validAmount = /^\d+(\.\d{1,18})?$/.test(amount.trim()) && Number(amount) > 0;

  return (
    <div className="backdrop-in fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Top up balance"
        onMouseDown={(e) => e.stopPropagation()}
        className="scale-in relative w-full max-w-md overflow-hidden rounded-[14px] border border-white/10 bg-panel/95 shadow-2xl shadow-black/70"
      >
        <div aria-hidden="true" className="cta-beam !h-40 !w-72 !-ml-36 opacity-70" />
        <header className="relative flex items-center justify-between border-b border-white/8 py-2 pr-2 pl-4">
          <h2 className="label">Top up balance</h2>
          <IconButton label="Close" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </header>

        <div className="relative space-y-4 p-4 text-sm">
          {status !== "signed_in" ? (
            <div className="space-y-3">
              <p className="leading-relaxed text-muted">Sign in with your wallet first. Deposits are credited to the wallet that sends them.</p>
              <Button variant="light" onClick={() => void signIn()} disabled={status === "signing_in" || status === "unavailable"}>
                <Wallet className="size-3.5" />
                {status === "signing_in" ? "Check your wallet…" : "Sign in with wallet"}
              </Button>
              {status === "unavailable" && <p className="text-xs text-warn">The account server can't be reached right now.</p>}
              {error && <p className="text-xs text-down">{error}</p>}
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between glass rounded-lg px-3 py-2.5">
                <span className="text-xs text-faint">Balance for {shortAddr(account?.address ?? "")}</span>
                <span className="num font-mono text-lg">{usd(account?.balanceUsd ?? 0)}</span>
              </div>

              {allowance && (
                <div className="flex items-start justify-between gap-3 rounded-lg border border-line px-3 py-2.5 text-xs leading-relaxed text-muted">
                  <span>
                    Free answers go first. After that each answer costs the provider's price plus {allowance.markupPct}%
                    {allowance.discountPct > 0 ? `, minus your ${allowance.discountPct}% tier discount` : ""}.{typicalAnswer > 0 && ` About ${usdFine(typicalAnswer)} for a typical ${cheapest?.name ?? ""} answer.`}
                  </span>
                  <TierBadge tier={allowance.tier} />
                </div>
              )}

              {info === undefined ? (
                <p className="text-muted">Loading deposit details…</p>
              ) : !info?.enabled || !info.vault ? (
                <div className="flex gap-2.5 rounded-lg border border-warn/25 bg-warn/[0.06] p-3 text-xs leading-relaxed text-warn">
                  <Clock className="mt-0.5 size-3.5 shrink-0" />
                  Deposits open once the {BRAND.chain} vault contract is deployed. Your account is ready; nothing else to do yet.
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 text-xs text-faint">Vault on {BRAND.chain} · chain {info.chainId}</div>
                    <div className="flex items-center gap-2 glass rounded-lg px-3 py-2 font-mono text-xs">
                      <span className="min-w-0 flex-1 truncate">{info.vault}</span>
                      <CopyButton value={info.vault} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <label className="flex h-9 flex-1 items-center rounded-md border border-line-2 bg-bg px-3 focus-within:border-accent">
                      <input
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        inputMode="decimal"
                        aria-label="Amount in HYPE"
                        className="num w-full bg-transparent font-mono outline-none"
                      />
                      <span className="text-xs text-faint">HYPE</span>
                    </label>
                    <Button variant="light" onClick={() => void send()} disabled={!validAmount || sending}>
                      {sending ? "Confirm in wallet…" : "Send"}
                    </Button>
                  </div>
                  <p className="text-xs leading-relaxed text-faint">
                    Credited at the HYPE price when the deposit has {info.confirmations} confirmations.
                    {info.assets.length > 1 && ` ${info.assets.slice(1).map((a) => a.symbol).join(", ")} deposits use the vault's deposit function.`}
                  </p>
                  {sendError && <p className="text-xs text-down">{sendError}</p>}
                  {sent && (
                    <p className="flex items-center gap-1.5 text-xs text-up">
                      <ArrowUpRight className="size-3.5" />
                      Sent {shortAddr(sent)}. Your balance updates after confirmation.
                    </p>
                  )}
                </div>
              )}

              {account && account.deposits.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs text-faint">Recent deposits</div>
                  <ul className="divide-y divide-line rounded-lg border border-line font-mono text-xs">
                    {account.deposits.slice(0, 5).map((d) => (
                      <li key={d.txHash} className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="text-muted">{shortAddr(d.txHash)}</span>
                        <Badge tone={d.status === "credited" ? "up" : "warn"}>{d.status === "credited" ? usd(d.usd) : "review"}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

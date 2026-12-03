import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Plus } from "lucide-react";
import { Button, CopyButton } from "./ui";
import { TierBadge } from "./Tier";
import { signOut } from "../lib/account";
import { useAllowance } from "../lib/assistant";
import { elq } from "../lib/tiers";
import { shortAddr, usd } from "../lib/format";

/** The signed-in wallet. Opens a small panel with the balance, top up and disconnect. */
export function AccountMenu({ address, balance, onTopUp }: { address: string; balance: number | null; onTopUp: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const allowance = useAllowance();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Button size="md" variant="secondary" className="h-7 font-mono text-xs" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="size-1.5 rounded-full bg-up" />
        {shortAddr(address)}
        <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>

      {open && (
        <div role="dialog" aria-label="Wallet" className="scale-in absolute top-full right-0 z-50 mt-2 w-72 overflow-hidden rounded-[10px] border border-line-2 bg-panel-2 shadow-2xl shadow-black/60 [--origin:top_right]">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
            <span className="size-1.5 rounded-full bg-up" />
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted" title={address}>
              {address}
            </span>
            <CopyButton value={address} label="Copy address" />
          </div>

          <div className="space-y-3 px-3 py-3">
            <div>
              <div className="label">Balance</div>
              <div className="num mt-1 font-mono text-2xl tracking-tight">{balance === null ? "—" : usd(balance)}</div>
            </div>
            {allowance && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-faint">Free answers left</div>
                  <div className="num mt-0.5 font-mono text-fg">
                    {allowance.remaining} / {allowance.limit}
                  </div>
                </div>
                <div>
                  <div className="text-faint">Tier</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <TierBadge tier={allowance.tier} />
                    {allowance.holding.balance !== null && <span className="num font-mono text-muted">{elq(allowance.holding.balance, allowance.holding.symbol)}</span>}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 border-t border-line p-2">
            <Button
              size="sm"
              variant="light"
              className="flex-1"
              onClick={() => {
                setOpen(false);
                onTopUp();
              }}
            >
              <Plus className="size-3.5" />
              Top up
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="flex-1 text-down hover:bg-down/10 hover:text-down"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
            >
              <LogOut className="size-3.5" />
              Disconnect
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

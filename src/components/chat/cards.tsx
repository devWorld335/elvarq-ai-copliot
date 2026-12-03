import type { CSSProperties, ReactNode } from "react";
import { Activity, ChartColumn, CircleCheck, LoaderCircle, OctagonAlert, ScanSearch, TriangleAlert, Users } from "lucide-react";
import { FundingBars, LineChart, RatioBar } from "../charts";
import { Badge, CopyButton, Delta, Stat } from "../ui";
import { age, count, pct, price, shortAddr, usd } from "../../lib/format";
import { getFunding, getMarket, getPrices, useLive } from "../../lib/live";
import type { Coin, Market } from "../../lib/mock";
import {
  fetchPositions,
  fetchToken,
  useResource,
  type CheckStatus,
  type PositionsResult,
  type Rating,
  type TokenReport,
} from "../../lib/onchain";

export function CardShell({
  icon,
  title,
  meta,
  footer,
  className = "",
  children,
}: {
  icon: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`fade-in overflow-hidden rounded-lg border border-line bg-panel ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-line bg-panel-2/40 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
          <span className="text-muted [&>svg]:size-3.5">{icon}</span>
          {title}
        </div>
        {meta && <div className="shrink-0 font-mono text-[11px] text-faint">{meta}</div>}
      </header>
      <div className="p-3.5">{children}</div>
      {footer && <footer className="border-t border-line px-3.5 py-2 text-[11px] text-faint">{footer}</footer>}
    </section>
  );
}

function CardState({ loading, error, what }: { loading: boolean; error: string | null; what: string }) {
  if (loading)
    return (
      <div className="flex items-center gap-2 py-6 text-[13px] text-muted">
        <LoaderCircle className="size-4 animate-spin text-accent" />
        <span className="text-shimmer">Reading {what}…</span>
      </div>
    );
  return (
    <div className="flex items-start gap-2 py-4 text-[13px] text-muted">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" />
      {error ?? `Couldn't load ${what}.`}
    </div>
  );
}

const hoursAgo = (series: number[]) => (i: number) => `${Math.round(((series.length - 1 - i) * 15) / 60)}h ago`;

/** Live while the page polls; `data` pins the snapshot the model answered from. */
export function MarketCard({ coin, data }: { coin: Coin; data?: { market: Market; closes: number[] } }) {
  useLive();
  const m = data?.market ?? getMarket(coin);
  const series = data?.closes && data.closes.length > 1 ? data.closes : getPrices(coin);
  if (!m) return <CardShell icon={<Activity />} title={`${coin}-PERP`} meta="hl_market · 24h" footer="Source: Hyperliquid public info API"><p className="py-4 text-[13px] text-muted">No live market data right now.</p></CardShell>;
  return (
    <CardShell icon={<Activity />} title={`${coin}-PERP`} meta="hl_market · 24h" footer="Source: Hyperliquid public info API">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="num font-mono text-2xl tracking-tight">${price(m.price)}</div>
          <Delta value={m.change24h} className="text-sm" />
        </div>
        <Badge tone={m.fundingHourly < 0 ? "down" : "up"}>Funding {pct(m.fundingHourly, 4)}/h</Badge>
      </div>
      <LineChart
        className="mt-3"
        height={92}
        data={series}
        tone={m.change24h >= 0 ? "up" : "down"}
        interactive
        format={(v) => `$${price(v)}`}
        label={hoursAgo(series)}
        ariaLabel={`${coin} price over 24 hours`}
      />
      <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
        <Stat label="Open interest" value={usd(m.openInterest)} />
        <Stat label="24h volume" value={usd(m.volume24h)} />
        <Stat label="Max leverage" value={`${m.maxLeverage}×`} />
      </div>
    </CardShell>
  );
}

export function FundingCard({ coin, data }: { coin: Coin; data?: number[] }) {
  useLive();
  const history = data && data.length ? data : getFunding(coin);
  if (!history.length) {
    return (
      <CardShell icon={<ChartColumn />} title={`${coin} funding`} meta="hl_funding_history" footer="Positive: longs pay shorts. Negative: shorts pay longs.">
        <p className="py-4 text-[13px] text-muted">No live funding data right now.</p>
      </CardShell>
    );
  }
  const now = history[history.length - 1];
  let streak = 0;
  for (let i = history.length - 1; i >= 0 && Math.sign(history[i]) === Math.sign(now); i--) streak++;
  return (
    <CardShell
      icon={<ChartColumn />}
      title={`${coin} funding`}
      meta={`hl_funding_history · ${history.length} × 1h`}
      footer="Positive: longs pay shorts. Negative: shorts pay longs."
    >
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Now, hourly" value={<Delta value={now} digits={4} />} />
        <Stat label="Annualized" value={<Delta value={now * 24 * 365} digits={1} />} />
        <Stat label={now < 0 ? "Negative for" : "Positive for"} value={`${streak}h`} />
      </div>
      <FundingBars className="mt-3" data={history} height={88} />
      <div className="mt-1 flex justify-between font-mono text-[10px] text-faint">
        <span>{history.length}h ago</span>
        <span>now</span>
      </div>
    </CardShell>
  );
}

export function PositionsCard({ coin, rows = 6, data }: { coin: Coin; rows?: number; data?: PositionsResult }) {
  const { data: result, error, loading } = useResource(data ? null : `${coin}:${rows}`, () => fetchPositions(coin, rows), data);
  const list = result?.positions.slice(0, rows) ?? [];
  const longs = list.filter((r) => r.side === "long").reduce((a, r) => a + r.sizeUsd, 0);
  const shorts = list.filter((r) => r.side === "short").reduce((a, r) => a + r.sizeUsd, 0);
  return (
    <CardShell
      icon={<Users />}
      title={`Largest ${coin} positions`}
      meta={`hl_positions · top ${rows}`}
      footer={
        result
          ? `Open positions among the ${count(result.scanned)} largest active accounts on the Hyperliquid leaderboard.`
          : "Open positions among the largest active accounts on the Hyperliquid leaderboard."
      }
    >
      {!result ? (
        <CardState loading={loading} error={error} what="positions from Hyperliquid" />
      ) : list.length === 0 ? (
        <p className="py-4 text-[13px] text-muted">None of the tracked accounts hold a {coin} position right now.</p>
      ) : (
        <>
          <div className="-mx-3.5 -mt-1 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[12px]">
              <thead>
                <tr className="text-[11px] text-faint">
                  <th className="px-3.5 py-2 font-normal">Wallet</th>
                  <th className="py-2 font-normal">Side</th>
                  <th className="py-2 text-right font-normal">Size</th>
                  <th className="py-2 text-right font-normal">Entry</th>
                  <th className="py-2 text-right font-normal">Liq. price</th>
                  <th className="px-3.5 py-2 text-right font-normal">uPnL</th>
                </tr>
              </thead>
              <tbody className="num font-mono">
                {list.map((r) => (
                  <tr key={`${r.address}-${r.side}`} className="border-t border-line transition-colors hover:bg-panel-2">
                    <td className="px-3.5 py-2 text-muted">
                      <a href={`https://app.hyperliquid.xyz/explorer/address/${r.address}`} target="_blank" rel="noreferrer" className="hover:text-fg">
                        {shortAddr(r.address)}
                      </a>
                    </td>
                    <td className="py-2">
                      <span className={r.side === "long" ? "text-up" : "text-down"}>
                        {r.side === "long" ? "Long" : "Short"} {r.leverage}×
                      </span>
                    </td>
                    <td className="py-2 text-right">{usd(r.sizeUsd)}</td>
                    <td className="py-2 text-right text-muted">{price(r.entry)}</td>
                    <td className="py-2 text-right">{r.liq === null ? "—" : price(r.liq)}</td>
                    <td className={`px-3.5 py-2 text-right ${r.pnlUsd >= 0 ? "text-up" : "text-down"}`}>{usd(r.pnlUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-1.5 flex justify-between font-mono text-[11px]">
              <span className="text-up">Long {usd(longs)}</span>
              <span className="text-down">Short {usd(shorts)}</span>
            </div>
            <RatioBar left={longs} right={shorts} />
          </div>
        </>
      )}
    </CardShell>
  );
}

const RATING: Record<Rating, { label: string; tone: "up" | "warn" | "down"; className: string; icon: ReactNode }> = {
  low: { label: "Low risk", tone: "up", className: "border-up/25 bg-up/[0.06] text-up", icon: <CircleCheck className="size-4" /> },
  caution: { label: "Caution", tone: "warn", className: "border-warn/25 bg-warn/[0.06] text-warn", icon: <TriangleAlert className="size-4" /> },
  high: { label: "High risk", tone: "down", className: "border-down/25 bg-down/[0.06] text-down", icon: <OctagonAlert className="size-4" /> },
};

const DASH = "—";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const taxPct = (v: number | null) => (isNum(v) ? `${v}%` : DASH);

export function CheckIcon({ status }: { status: CheckStatus }) {
  if (status === "ok") return <CircleCheck className="size-4 shrink-0 text-up" aria-label="Passed" />;
  if (status === "warn") return <TriangleAlert className="size-4 shrink-0 text-warn" aria-label="Warning" />;
  return <OctagonAlert className="size-4 shrink-0 text-down" aria-label="Failed" />;
}

export function TokenRiskCard({ address, full = false, report }: { address: string; full?: boolean; report?: TokenReport }) {
  const { data: r, error, loading } = useResource(report ? null : address.toLowerCase(), () => fetchToken(address), report);
  if (!r) {
    return (
      <CardShell icon={<ScanSearch />} title="Token check" meta={`ely_token · ${shortAddr(address)}`}>
        <CardState loading={loading} error={error} what={`${shortAddr(address)} on Elysium`} />
      </CardShell>
    );
  }
  const rating = RATING[r.rating] ?? RATING.high;
  const checks = Array.isArray(r.checks) ? r.checks : [];
  return (
    <CardShell
      icon={<ScanSearch />}
      title={
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{r.symbol ?? "Token check"}</span>
          {r.name && <span className="truncate font-normal text-muted">{r.name}</span>}
        </span>
      }
      meta={`ely_token · ${shortAddr(r.address ?? address)}`}
      footer={`Read from ${r.chain ?? "Elysium"} (chain ${r.chainId ?? 99901}). Checks describe the contract and its holders, not the price.`}
    >
      {r.hasCode === false && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-down/25 bg-down/[0.06] px-3 py-2.5 text-[13px] text-down">
          <OctagonAlert className="size-4 shrink-0" />
          No contract at this address on Elysium
        </div>
      )}
      <div className={`pop flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${rating.className}`}>
        <div className="flex items-center gap-2 text-sm font-medium">
          {rating.icon}
          {rating.label}
        </div>
        <div className="num font-mono text-sm">{isNum(r.score) ? `${r.score}/100` : "—"}</div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Launchpad" value={r.launchpad ?? DASH} />
        <Stat label="Age" value={isNum(r.ageHours) ? age(r.ageHours) : DASH} />
        <Stat label="Liquidity" value={isNum(r.liquidityUsd) ? usd(r.liquidityUsd) : DASH} />
        <Stat label="Holders" value={isNum(r.holders) ? count(r.holders) : DASH} />
      </div>

      {full && (
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
          <Stat label="Supply" value={r.totalSupplyFormatted ?? DASH} />
          <Stat label="Price" value={isNum(r.priceUsd) ? `$${price(r.priceUsd)}` : DASH} />
          <Stat label="Market cap" value={isNum(r.marketCapUsd) ? usd(r.marketCapUsd) : DASH} />
          <Stat label="Buy / sell tax" value={isNum(r.buyTax) || isNum(r.sellTax) ? `${taxPct(r.buyTax)} / ${taxPct(r.sellTax)}` : DASH} />
          <Stat label="Owner" value={r.owner ? shortAddr(r.owner) : DASH} />
          <Stat label="Can mint" value={r.canMint === null || r.canMint === undefined ? DASH : r.canMint ? "Yes" : "No"} />
          <Stat
            label="Contract"
            value={
              <span className="flex items-center gap-1">
                {shortAddr(r.address ?? address)}
                <CopyButton value={r.address ?? address} label="Copy contract address" />
              </span>
            }
          />
        </div>
      )}

      <ul className="mt-3 divide-y divide-line border-t border-line">
        {checks.map((c, i) => (
          <li key={`${c.label}-${i}`} className="rise flex gap-3 py-2.5" style={{ "--delay": `${120 + i * 70}ms` } as CSSProperties}>
            <CheckIcon status={c.status} />
            <div className="min-w-0">
              <div className="text-[13px] font-medium">{c.label}</div>
              <div className="mt-0.5 text-xs leading-relaxed text-muted">{c.detail}</div>
            </div>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

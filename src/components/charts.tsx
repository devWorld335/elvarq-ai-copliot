import { useId, useState, type MouseEvent } from "react";
import { pct } from "../lib/format";

type Tone = "up" | "down" | "accent" | "muted";

const STROKE: Record<Tone, string> = {
  up: "var(--up)",
  down: "var(--down)",
  accent: "var(--accent)",
  muted: "var(--muted)",
};

function useHover(length: number) {
  const [hover, setHover] = useState<number | null>(null);
  const onMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - rect.left) / rect.width) * (length - 1));
    setHover(Math.max(0, Math.min(length - 1, i)));
  };
  return { hover, onMouseMove, onMouseLeave: () => setHover(null) };
}

function Tip({ left, children }: { left: number; children: string }) {
  return (
    <div
      className="num pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-md border border-line-2 bg-panel-3 px-2 py-1 font-mono text-[11px] whitespace-nowrap text-fg shadow-lg shadow-black/40"
      style={{ left: `clamp(64px, ${left}%, calc(100% - 64px))` }}
    >
      {children}
    </div>
  );
}

export function LineChart({
  data,
  tone = "accent",
  height = 120,
  fill = true,
  interactive = false,
  animate = true,
  format = (v) => v.toFixed(2),
  label = (i) => String(i),
  ariaLabel,
  className = "",
}: {
  data: number[];
  tone?: Tone;
  height?: number;
  fill?: boolean;
  interactive?: boolean;
  animate?: boolean;
  format?: (value: number) => string;
  label?: (index: number) => string;
  ariaLabel: string;
  className?: string;
}) {
  const gradientId = `g${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { hover, onMouseMove, onMouseLeave } = useHover(data.length);
  if (data.length < 2) return <div role="img" aria-label={ariaLabel} className={className} style={{ height }} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const x = (i: number) => (i / (data.length - 1)) * 100;
  const y = (v: number) => (1 - 0.08 - ((v - min) / span) * 0.84) * 100;
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join("");

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`relative ${className}`}
      style={{ height }}
      onMouseMove={interactive ? onMouseMove : undefined}
      onMouseLeave={interactive ? onMouseLeave : undefined}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-0 size-full overflow-visible ${animate ? "clip-reveal" : ""}`}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={STROKE[tone]} stopOpacity="0.2" />
            <stop offset="100%" stopColor={STROKE[tone]} stopOpacity="0" />
          </linearGradient>
        </defs>
        {fill && <path d={`${line}L100,100L0,100Z`} fill={`url(#${gradientId})`} />}
        <path d={line} fill="none" stroke={STROKE[tone]} strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {hover !== null && (
        <>
          <div className="pointer-events-none absolute inset-y-0 w-px bg-line-2" style={{ left: `${x(hover)}%` }} />
          <div
            className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg"
            style={{ left: `${x(hover)}%`, top: `${y(data[hover])}%`, background: STROKE[tone] }}
          />
          <Tip left={x(hover)}>{`${label(hover)} · ${format(data[hover])}`}</Tip>
        </>
      )}
    </div>
  );
}

export function FundingBars({
  data,
  height = 96,
  interactive = true,
  animate = true,
  className = "",
}: {
  data: number[];
  height?: number;
  interactive?: boolean;
  animate?: boolean;
  className?: string;
}) {
  const { hover, onMouseMove, onMouseLeave } = useHover(data.length);
  if (!data.length) return <div role="img" aria-label="Hourly funding" className={className} style={{ height }} />;
  const maxAbs = Math.max(...data.map(Math.abs)) || 1;
  const w = 100 / data.length;
  const hoursAgo = (i: number) => data.length - 1 - i;

  return (
    <div
      role="img"
      aria-label={`Hourly funding over the last ${data.length} hours`}
      className={`relative ${className}`}
      style={{ height }}
      onMouseMove={interactive ? onMouseMove : undefined}
      onMouseLeave={interactive ? onMouseLeave : undefined}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <line x1="0" x2="100" y1="50" y2="50" stroke="var(--line-2)" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        {data.map((v, i) => {
          const h = Math.max((Math.abs(v) / maxAbs) * 46, 0.8);
          return (
            <rect
              key={i}
              x={i * w + w * 0.16}
              width={w * 0.68}
              y={v >= 0 ? 50 - h : 50}
              height={h}
              fill={v >= 0 ? "var(--up)" : "var(--down)"}
              opacity={hover === null || hover === i ? 0.9 : 0.3}
              className={animate ? `bar-grow ${v >= 0 ? "up" : "down"}` : undefined}
              style={animate ? { animationDelay: `${i * 14}ms`, transition: "opacity 150ms" } : { transition: "opacity 150ms" }}
            />
          );
        })}
      </svg>
      {hover !== null && (
        <Tip left={(hover + 0.5) * w}>{`${hoursAgo(hover) === 0 ? "now" : `${hoursAgo(hover)}h ago`} · ${pct(data[hover], 4)}`}</Tip>
      )}
    </div>
  );
}

export function RatioBar({ left, right, className = "" }: { left: number; right: number; className?: string }) {
  const total = left + right || 1;
  return (
    <div className={`clip-reveal flex h-1.5 overflow-hidden rounded-full bg-panel-3 ${className}`}>
      <div className="bg-up" style={{ width: `${(left / total) * 100}%` }} />
      <div className="bg-down" style={{ width: `${(right / total) * 100}%` }} />
    </div>
  );
}

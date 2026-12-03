import { memo, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Database,
  Fingerprint,
  Globe,
  Info,
  KeyRound,
  Laptop,
  Lock,
  Plus,
  Receipt,
  ScrollText,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { Reveal } from "../components/Reveal";
import { LogoMark } from "../components/Logo";
import { FundingCard, MarketCard, PositionsCard, TokenRiskCard } from "../components/chat/cards";
import { BRAND } from "../lib/brand";
import { pct, shortAddr, usd } from "../lib/format";
import { useLive } from "../lib/live";
import { COINS } from "../lib/mock";
import { estimateCost, useCatalog, useModels } from "../lib/models";
import { useAllowance } from "../lib/assistant";
import { elq, paidPrice, useTokenStatus } from "../lib/tiers";
import type { GhostWorld } from "../three/ghostWorld";

const SECTIONS = [
  { id: "how", label: "How it works" },
  { id: "strip", label: "Stripping" },
  { id: "tools", label: "Tools" },
  { id: "receipts", label: "Receipts" },
  { id: "pricing", label: "Pricing" },
  { id: "token", label: `$${BRAND.ticker}` },
  { id: "security", label: "Security" },
  { id: "faq", label: "FAQ" },
] as const;

export default function Landing() {
  return (
    <div className="night relative min-h-full overflow-x-clip">
      <World />
      <Content />
      <SideNav />
    </div>
  );
}

const Content = memo(function Content() {
  return (
    <div className="relative z-10">
      <Header />
      <Hero />
      <LiveStrip />
      <Problem />
      <Stripping />
      <Tools />
      <Receipts />
      <Pricing />
      <Token />
      <Security />
      <Faq />
      <Closing />
      <Footer />
    </div>
  );
});

/* ---------- Shared bits ---------- */

function useInView<T extends Element>(rootMargin = "0px 0px -15% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, seen] as const;
}

function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return active;
}

function Head({ eyebrow, title, body, extra, center = false }: { eyebrow: string; title: ReactNode; body?: ReactNode; extra?: ReactNode; center?: boolean }) {
  return (
    <Reveal className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <div className={`flex items-center gap-3 ${center ? "justify-center" : ""}`}>
        <span className="eyebrow">{eyebrow}</span>
        {extra}
      </div>
      <h2 className="mega dot-end mt-5 text-[clamp(2.8rem,6.4vw,5.6rem)]">{title}</h2>
      {body && <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-[var(--ink-2)]">{body}</p>}
    </Reveal>
  );
}

function Section({ id, children, className = "" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`relative mx-auto max-w-[1200px] scroll-mt-20 px-5 py-24 md:py-32 ${className}`}>
      {children}
    </section>
  );
}

function Range({ value, min, max, step = 1, onChange, label }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string }) {
  return (
    <input
      type="range"
      aria-label={label}
      className="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
    />
  );
}

/* ---------- World ---------- */

function World() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let world: GhostWorld | null = null;
    let cancelled = false;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      world?.setProgress(max > 0 ? window.scrollY / max : 0);
    };
    void import("../three/ghostWorld").then(({ createGhostWorld }) => {
      if (cancelled || !canvas.current) return;
      try {
        world = createGhostWorld(canvas.current);
        onScroll();
      } catch {
        // No WebGL: the page reads fine on the plain night background.
      }
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener("scroll", onScroll);
      world?.dispose();
    };
  }, []);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 block h-svh w-full" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(60%_50%_at_50%_45%,rgba(5,7,10,0.55),rgba(5,7,10,0.15)_70%,transparent)]" />
    </>
  );
}

/* ---------- Header and nav ---------- */

function Header() {
  const active = useActiveSection();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`sticky top-0 z-30 transition-colors duration-300 ${scrolled ? "border-b border-[var(--line)] bg-[#05070a]/80 backdrop-blur-md" : ""}`}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label={`${BRAND.name} home`}>
          <LogoMark className="size-8 text-[#f1fffb] drop-shadow-[0_0_10px_rgba(125,251,216,0.6)]" />
          <span className="text-[20px] font-bold tracking-[-0.04em] lowercase">{BRAND.name}</span>
          <span className="hidden font-mono text-[10px] tracking-[0.2em] text-[var(--ink-3)] uppercase xl:inline">Private AI layer</span>
        </Link>
        <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Sections">
          {SECTIONS.filter((s) => s.id !== "strip" && s.id !== "faq").map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`rounded-lg px-3 py-1.5 text-[14px] transition-colors ${active === s.id ? "bg-[rgba(200,255,240,0.06)] text-[var(--ink)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]"}`}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <SocialLinks className="max-md:hidden" />
          <Link to="/app" className="btn-black">
            Open app
          </Link>
        </div>
      </div>
    </header>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M21.94 4.36a1.2 1.2 0 0 0-1.22-.2L2.9 11.06c-.9.36-.88 1.64.03 1.97l4.55 1.64 1.76 5.6c.2.63.98.84 1.46.4l2.55-2.34 4.7 3.45c.6.44 1.46.11 1.62-.62L22.2 5.5a1.2 1.2 0 0 0-.26-1.14zM9.4 14.2l8.1-5.1-6.3 6.3-.27 3.1z" />
    </svg>
  );
}

/** Contract address from the backend. Updates by itself when the backend publishes or changes it. */
function CaBadge({ className = "", compact = false, prominent = false }: { className?: string; compact?: boolean; prominent?: boolean }) {
  const { ca } = useLive();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!ca) return;
    void navigator.clipboard?.writeText(ca).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div
      className={`inline-flex max-w-full items-center gap-2.5 rounded-full border py-1.5 pr-1.5 pl-4 font-mono ${
        prominent
          ? "border-[rgba(125,251,216,0.45)] bg-[rgba(125,251,216,0.07)] text-[13.5px] shadow-[0_0_28px_-6px_rgba(125,251,216,0.55)] sm:py-2 sm:pl-5"
          : "border-[var(--line)] bg-[rgba(200,255,240,0.03)] text-[12px]"
      } ${className}`}
    >
      <span className={`tracking-[0.18em] uppercase ${prominent ? "font-bold text-[var(--accent)]" : "text-[var(--ink-3)]"}`}>CA</span>
      {ca ? (
        <>
          <span className="text-[var(--ink)]" title={ca}>
            <span className={compact ? "hidden" : "max-sm:hidden"}>{ca}</span>
            <span className={compact ? "" : "sm:hidden"}>{shortAddr(ca)}</span>
          </span>
          <button type="button" onClick={copy} aria-label="Copy contract address" className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[rgba(200,255,240,0.08)] px-3 text-[11.5px] text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]">
            {copied ? <Check className="size-3.5 text-[var(--good)]" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </>
      ) : (
        <span className="pr-3 text-[var(--ink-2)]">Coming soon</span>
      )}
    </div>
  );
}

function SocialLinks({ className = "" }: { className?: string }) {
  const item = "inline-flex size-[38px] items-center justify-center rounded-[10px] border border-[var(--line)] text-[var(--ink-2)] transition-colors hover:border-[var(--line-2,var(--line))] hover:bg-[rgba(200,255,240,0.06)] hover:text-[var(--ink)]";
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <a href={BRAND.x} target="_blank" rel="noopener noreferrer" aria-label={`${BRAND.name} on X`} title="Follow on X" className={item}>
        <XIcon className="size-4" />
      </a>
      <a href={BRAND.telegram} target="_blank" rel="noopener noreferrer" aria-label={`${BRAND.name} on Telegram`} title="Join on Telegram" className={item}>
        <TelegramIcon className="size-[18px]" />
      </a>
    </div>
  );
}

function SideNav() {
  const active = useActiveSection();
  return (
    <nav aria-label="Section progress" className="fixed top-1/2 right-4 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 xl:flex">
      {SECTIONS.map((s) => (
        <a key={s.id} href={`#${s.id}`} title={s.label} className="group flex h-4 items-center">
          <span
            className={`block w-[7px] rounded-full border transition-all duration-300 ${
              active === s.id ? "h-4 border-[var(--accent)] bg-[var(--accent)]" : "h-[7px] border-[var(--ink-3)] bg-transparent group-hover:border-[var(--ink)]"
            }`}
          />
        </a>
      ))}
    </nav>
  );
}

/* ---------- Hero and live strip ---------- */

function Hero() {
  return (
    <section className="relative mx-auto flex min-h-[calc(100svh-64px)] max-w-[1200px] flex-col items-center justify-center px-5 pt-10 pb-24 text-center">
      <CaBadge prominent className="rise mb-7 [--delay:40ms]" />
      <div className="rise font-mono text-[11px] tracking-[0.26em] text-[var(--ink-2)] uppercase [--delay:80ms]">The private AI layer for Hyperliquid & {BRAND.chain}</div>
      <h1 className="mega ghost-text rise mt-6 text-[clamp(3.6rem,11vw,9.8rem)] [--delay:160ms]">
        ask anything,
        <br />
        unseen<span className="dot" />
      </h1>
      <p className="rise mt-8 max-w-[640px] text-[18px] leading-relaxed text-[var(--ink-2)] [--delay:280ms]">
        Live funding, positions and token checks in every answer. Your wallet, IP and device are stripped before the question leaves our server.
      </p>
      <div className="rise mt-8 flex max-w-[720px] flex-wrap justify-center gap-2 [--delay:380ms]">
        <span className="chip">
          <span className="chip-icon">
            <Database className="size-3.5" />
          </span>
          <b className="text-[var(--ink)]">0</b> prompts stored
        </span>
        <span className="chip">
          <span className="chip-icon">
            <Fingerprint className="size-3.5" />
          </span>
          <b className="text-[var(--ink)]">4</b> identity fields stripped
        </span>
        <span className="chip">
          <span className="chip-icon">
            <Receipt className="size-3.5" />
          </span>
          <b className="text-[var(--ink)]">Receipt</b> on every answer
        </span>
        <span className="chip">
          <span className="chip-icon !bg-[rgba(110,231,160,0.12)] !text-[var(--good)]">
            <Check className="size-3.5" />
          </span>
          <b className="text-[var(--ink)]">Live on {BRAND.chain}</b>
          <span className="font-mono text-[11.5px] text-[var(--accent)]">chain {BRAND.chainId}</span>
        </span>
      </div>
      <div className="rise mt-9 flex flex-wrap justify-center gap-3 [--delay:480ms]">
        <Link to="/app" className="btn-accent group">
          Open the app
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <a href="#how" className="btn-plain">
          How it works
          <ArrowDown className="size-4" />
        </a>
      </div>
      <div className="absolute bottom-6 font-mono text-[10.5px] tracking-[0.3em] text-[var(--ink-3)] uppercase">Scroll</div>
    </section>
  );
}

function LiveStrip() {
  const { markets, status } = useLive();
  const cells: { value: ReactNode; label: string; meta: string; tone?: "good" | "bad" }[] = [
    ...COINS.map((c) => {
      const m = markets[c];
      return {
        value: m ? usd(m.price) : "—",
        label: m ? `${c} · ${pct(m.change24h)}` : c,
        meta: m ? `funding ${pct(m.fundingHourly, 4)}/h` : "waiting for data",
        tone: (m && m.change24h >= 0 ? "good" : m ? "bad" : undefined) as "good" | "bad" | undefined,
      };
    }),
  ];
  return (
    <div className="relative mx-auto max-w-[1200px] px-5">
      <Reveal className="card overflow-hidden">
        <div className="grid grid-cols-2 md:grid-cols-4">
          {cells.map((c, i) => (
            <div key={i} className="border-r border-b border-[var(--line)] p-5 last:border-r-0 md:border-b-0">
              <div className="num text-[26px] font-bold tracking-[-0.03em]">{c.value}</div>
              <div className={`mt-1 text-[13.5px] font-medium ${c.tone === "good" ? "text-[var(--good)]" : c.tone === "bad" ? "text-[var(--bad)]" : ""}`}>{c.label}</div>
              <div className="mt-2 truncate font-mono text-[10.5px] text-[var(--ink-3)]">{c.meta}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--line)] bg-[rgba(200,255,240,0.025)] px-5 py-3 text-[13px]">
          <span className="relative flex size-2">
            <span className={`pulse-ring absolute inset-0 rounded-full ${status === "live" ? "bg-[var(--good)]" : "bg-[var(--ink-3)]"}`} />
            <span className={`relative size-2 rounded-full ${status === "live" ? "bg-[var(--good)]" : "bg-[var(--ink-3)]"}`} />
          </span>
          <b>Markets right now</b>
          <span className="text-[var(--ink-2)]">
            {status === "live" ? "Read live from Hyperliquid. Nothing on this strip is estimated." : status === "offline" ? "The market API isn't answering, so nothing is shown." : "Waiting for the market API."}
          </span>
          <span className="ml-auto font-mono text-[11px] text-[var(--ink-3)]">
            Hyperliquid · {BRAND.chain} {BRAND.chainId}
          </span>
        </div>
      </Reveal>
    </div>
  );
}

/* ---------- The problem ---------- */

function LoggedDiagram() {
  const QUESTIONS = ["who's long ETH?", "is $PURR safe?", "BTC funding flip?", "HYPE OI 24h?", "largest SOL shorts?"];
  const [rows, setRows] = useState(() => [0, 1, 2].map((i) => ({ id: i, q: QUESTIONS[i] })));
  useEffect(() => {
    let n = 3;
    const id = window.setInterval(() => {
      setRows((r) => [{ id: n, q: QUESTIONS[n % QUESTIONS.length] }, ...r].slice(0, 4));
      n++;
    }, 1800);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="well h-[170px] overflow-hidden p-3 font-mono text-[10.5px]">
      <div className="mb-2 flex justify-between text-[var(--ink-3)]">
        <span>prompt_logs</span>
        <span>wallet · ip</span>
      </div>
      {rows.map((r, i) => (
        <div
          key={r.id}
          className={`row-in mb-1.5 flex items-center justify-between gap-2 rounded-md border bg-[var(--raise)] px-2 py-1.5 ${i === 0 ? "border-[var(--bad)]/40 text-[var(--ink)]" : "border-[var(--line)] text-[var(--ink-2)]"}`}
        >
          <span className="truncate">"{r.q}"</span>
          <span className={i === 0 ? "text-[var(--bad)]" : ""}>0x7a3f · 82.14.66.7</span>
        </div>
      ))}
    </div>
  );
}

function LinkedDiagram() {
  const nodes = [
    [52, 34, "eth funding?"],
    [210, 30, "is $PURR safe?"],
    [48, 128, "who's long btc?"],
    [214, 132, "hype oi?"],
  ] as const;
  return (
    <div className="well h-[170px]">
      <svg viewBox="0 0 262 168" className="size-full">
        {nodes.map(([x, y], i) => (
          <line key={i} x1={131} y1={84} x2={x} y2={y} stroke="var(--bad)" strokeWidth="1.2" className="dash-flow" />
        ))}
        {nodes.map(([x, y, t]) => (
          <g key={t}>
            <rect x={x - 42} y={y - 11} width="84" height="22" rx="11" fill="#0a1114" stroke="rgba(200,255,240,.16)" />
            <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="var(--ink-2)">
              {t}
            </text>
          </g>
        ))}
        <circle cx="131" cy="84" r="24" fill="none" stroke="var(--bad)" strokeOpacity=".3" className="pulse-ring" style={{ transformOrigin: "131px 84px" }} />
        <rect x="99" y="72" width="64" height="24" rx="6" fill="var(--bad)" />
        <text x="131" y="88" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#1a0509">
          0x7a3f…
        </text>
      </svg>
    </div>
  );
}

function FrontrunDiagram() {
  return (
    <div className="well h-[170px]">
      <svg viewBox="0 0 262 168" className="size-full">
        <text x="16" y="112" fontSize="9" fontFamily="var(--font-mono)" fill="var(--ink-3)">
          price
        </text>
        <path d="M16 120 H96 L120 78 H250" fill="none" stroke="var(--ink)" strokeWidth="1.6" />
        <rect x="120" y="78" width="70" height="42" fill="rgba(255,122,138,.1)" stroke="var(--bad)" strokeDasharray="3 3" />
        <text x="155" y="103" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="var(--bad)">
          they bought first
        </text>
        <g className="float-y">
          <rect x="104" y="40" width="12" height="12" transform="rotate(45 110 46)" fill="var(--bg)" stroke="var(--bad)" strokeWidth="1.4" />
          <text x="124" y="50" fontSize="10" fontFamily="var(--font-mono)" fill="var(--bad)">
            reads your log
          </text>
        </g>
        <path d="M200 150 V92" stroke="var(--accent)" strokeWidth="1.6" markerEnd="url(#arr)" />
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
          </marker>
        </defs>
        <text x="200" y="162" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--accent)">
          your buy
        </text>
      </svg>
    </div>
  );
}

function Problem() {
  const cards = [
    { n: "01", tag: "Logged", icon: <ScrollText className="size-4" />, title: "Your question is stored next to your wallet.", body: "Most AI apps keep prompts with the account that sent them. A trading question is a position you haven't opened yet.", art: <LoggedDiagram /> },
    { n: "02", tag: "Linked", icon: <Wallet className="size-4" />, title: "One wallet ties every question together.", body: "Each prompt alone says little. Linked to one wallet, they map your watchlist, your timing and your size.", art: <LinkedDiagram /> },
    { n: "03", tag: "Front-run", icon: <Fingerprint className="size-4" />, title: "Whoever reads the log can trade first.", body: "A leaked log, a curious employee or a breach. Anyone who sees the question sees the trade coming.", art: <FrontrunDiagram /> },
  ];
  return (
    <Section id="how">
      <Head eyebrow="The problem" title="every question leaks your edge" body="Three quiet leaks. None of them show up in the chat window, and the trader pays for every one." />
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        {cards.map((c, i) => (
          <Reveal key={c.n} delay={i * 90} className="card flex flex-col p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.18em] uppercase">
                <span className="grid size-8 place-items-center rounded-lg bg-[rgba(255,122,138,0.08)] text-[var(--bad)]">{c.icon}</span>
                {c.tag}
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-3)]">{c.n}</span>
            </div>
            {c.art}
            <h3 className="mt-5 text-[19px] leading-snug font-semibold tracking-[-0.02em]">{c.title}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-2)]">{c.body}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="card mt-4 flex flex-wrap items-center gap-4 px-6 py-5">
        <LogoMark className="size-11 text-[#f1fffb] drop-shadow-[0_0_12px_rgba(125,251,216,0.6)]" />
        <p className="text-[clamp(1.3rem,2.4vw,1.75rem)] font-bold tracking-[-0.03em]">
          {BRAND.name} closes all three, <span className="text-[var(--accent)]">on every question.</span>
        </p>
        <a href="#strip" className="btn-plain ml-auto !h-10 !text-[13.5px]">
          See how
          <ArrowDown className="size-4" />
        </a>
      </Reveal>
    </Section>
  );
}

/* ---------- Stripping: the interactive request inspector ---------- */

const IDENTITY = [
  { key: "user", label: "user", value: "usr_29f81c", icon: <Fingerprint className="size-3.5" /> },
  { key: "wallet", label: "wallet", value: "0x7a3f…8d05", icon: <Wallet className="size-3.5" /> },
  { key: "ip", label: "x-forwarded-for", value: "82.14.66.7", icon: <Globe className="size-3.5" /> },
  { key: "ua", label: "user-agent", value: "Chrome/131 · Windows", icon: <Laptop className="size-3.5" /> },
];

const STEPS = [
  { title: "Received", body: "Over TLS, from your browser", privateOnly: false },
  { title: "Identity stripped", body: "Wallet, IP, device and user ID removed", privateOnly: true },
  { title: "Shared key", body: "Sent under one key used by everyone", privateOnly: true },
  { title: "Zero retention", body: "Provider told not to store or train", privateOnly: true },
  { title: "Answer + receipt", body: "Generation ID, tokens and cost", privateOnly: false },
];

function Inspector() {
  const [mode, setMode] = useState<"private" | "ordinary">("private");
  const [question, setQuestion] = useState("ETH funding just flipped. Who's positioned?");
  const [stage, setStage] = useState(-1);
  const [ref, seen] = useInView<HTMLDivElement>();
  const timer = useRef(0);

  const run = useCallback(() => {
    window.clearInterval(timer.current);
    setStage(0);
    let s = 0;
    timer.current = window.setInterval(() => {
      s++;
      setStage(s);
      if (s >= STEPS.length) window.clearInterval(timer.current);
    }, 800);
  }, []);

  useEffect(() => {
    if (seen) run();
  }, [seen, run]);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const isPrivate = mode === "private";
  const stripped = isPrivate && stage >= 1;
  const shared = isPrivate && stage >= 2;
  const retention = isPrivate && stage >= 3;
  const done = stage >= STEPS.length;
  const leaked = stripped ? 0 : IDENTITY.length;

  return (
    <div ref={ref} className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--line)] px-5 py-4">
        <span className="grid size-9 place-items-center rounded-xl bg-[rgba(125,251,216,0.1)] text-[var(--accent)]">
          <Fingerprint className="size-4.5" />
        </span>
        <b className="text-[17px] tracking-[-0.02em]">Request inspector</b>
        <div className="ml-auto flex rounded-xl border border-[var(--line)] bg-[rgba(200,255,240,0.03)] p-1 text-[13px]">
          {(["private", "ordinary"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                run();
              }}
              className={`rounded-lg px-3 py-1.5 font-medium transition-all ${mode === m ? (m === "private" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--bad)] text-[#1a0509]") : "text-[var(--ink-2)] hover:text-[var(--ink)]"}`}
            >
              {m === "private" ? `Through ${BRAND.name}` : "Ordinary AI app"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[300px_1fr_1.15fr]">
        <div className="border-b border-[var(--line)] p-5 lg:border-r lg:border-b-0">
          <div className="eyebrow !text-[10px]">Your question</div>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value.slice(0, 140))}
            rows={3}
            className="mt-3 w-full resize-none rounded-xl border border-[var(--line-2)] bg-[var(--raise)] px-3 py-2.5 text-[14px] leading-snug outline-none focus:border-[var(--accent)]"
          />
          <div className="eyebrow mt-5 !text-[10px]">Attached by your browser</div>
          <ul className="mt-3 space-y-1.5">
            {IDENTITY.map((f) => (
              <li key={f.key} className="flex items-center gap-2 text-[13px]">
                <span className="grid size-6 place-items-center rounded-md bg-[rgba(200,255,240,0.05)] text-[var(--ink-2)]">{f.icon}</span>
                <span className="text-[var(--ink-2)]">{f.label}</span>
                <span className="ml-auto font-mono text-[11px]">{f.value}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={run} className="btn-accent mt-6 !h-10 w-full justify-center !text-[13.5px]">
            Send question
            <ArrowRight className="size-4" />
          </button>
        </div>

        <div className="border-b border-[var(--line)] p-5 lg:border-r lg:border-b-0">
          <div className="eyebrow !text-[10px]">Inside our server</div>
          <ol className="mt-4 space-y-2">
            {STEPS.map((s, i) => {
              const skipped = !isPrivate && s.privateOnly;
              const state = stage > i ? (skipped ? "skipped" : "done") : stage === i ? "working" : "waiting";
              return (
                <li
                  key={s.title}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors duration-300 ${
                    state === "working" ? "border-[var(--accent)]/40 bg-[rgba(125,251,216,0.05)]" : state === "skipped" ? "border-[var(--bad)]/25 bg-[rgba(255,122,138,0.04)]" : "border-[var(--line)] bg-[var(--raise)]"
                  }`}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-[10.5px] ${
                      state === "done" ? "bg-[var(--good)] text-[var(--bg)]" : state === "skipped" ? "bg-[var(--bad)] text-[var(--bg)]" : state === "working" ? "bg-[var(--accent)] text-[var(--bg)]" : "bg-[rgba(200,255,240,0.07)] text-[var(--ink-2)]"
                    }`}
                  >
                    {state === "done" ? <Check className="size-3.5" /> : state === "skipped" ? <X className="size-3.5" /> : i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold">{s.title}</div>
                    <div className="truncate text-[12px] text-[var(--ink-2)]">{skipped ? "Not done by ordinary apps" : s.body}</div>
                  </div>
                  <span className={`ml-auto font-mono text-[10px] ${state === "working" ? "text-[var(--accent)]" : state === "skipped" ? "text-[var(--bad)]" : "text-[var(--ink-3)]"}`}>{state}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <div className="eyebrow !text-[10px]">What the model provider receives</div>
            <span className={`mono-tag ${leaked ? "!border-[var(--bad)]/40 !text-[var(--bad)]" : "!border-[var(--good)]/40 !text-[var(--good)]"}`}>
              {leaked} identity fields
            </span>
          </div>
          <div className="code-panel mt-3 p-4 font-mono text-[12px] leading-[1.75]">
            <div className="text-[#5f7672]">POST /v1/chat/completions</div>
            <div>{"{"}</div>
            {IDENTITY.map((f) => (
              <div
                key={f.key + mode + String(stripped)}
                className={`pl-4 ${stripped ? "strip-out bg-[linear-gradient(#ff6b64,#ff6b64)] bg-[length:0_1.5px] bg-[position:0_55%] bg-no-repeat" : ""}`}
              >
                <span className="text-[#9db8ff]">"{f.label}"</span>: <span className={stripped ? "text-[#5f7672]" : "text-[#ffb3ad]"}>"{f.value}"</span>,
              </div>
            ))}
            <div className="pl-4">
              <span className="text-[#9db8ff]">"api_key"</span>:{" "}
              <span className={shared ? "text-[#7ee0b5]" : "text-[#ffb3ad]"}>{shared ? '"elvarq-shared-key"' : '"sk-…your-own-key"'}</span>,
            </div>
            {retention && (
              <div className="row-in pl-4">
                <span className="text-[#9db8ff]">"provider"</span>: {"{ "}
                <span className="text-[#9db8ff]">"data_collection"</span>: <span className="text-[#7ee0b5]">"deny"</span>
                {" },"}
              </div>
            )}
            <div className="pl-4">
              <span className="text-[#9db8ff]">"messages"</span>: [{"{ "}
              <span className="text-[#9db8ff]">"content"</span>: <span className="text-[#e8fbf6]">"{question || "…"}"</span>
              {" }"}]
            </div>
            <div>{"}"}</div>
          </div>
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px] transition-colors ${
              !done ? "border-[var(--line)] text-[var(--ink-2)]" : isPrivate ? "border-[var(--good)]/30 bg-[rgba(110,231,160,0.06)] text-[var(--good)]" : "border-[var(--bad)]/30 bg-[rgba(255,122,138,0.05)] text-[var(--bad)]"
            }`}
          >
            {done ? isPrivate ? <ShieldCheck className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" /> : <span className="mt-1.5 size-2 shrink-0 animate-pulse rounded-full bg-[var(--accent)]" />}
            {!done ? "Sending…" : isPrivate ? "Only the question left our server. Nothing in it points back to you." : "Your question went out with your wallet, IP, device and account attached."}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stripping() {
  const steps = [
    { n: 1, t: "You ask", b: "In plain words, from your browser" },
    { n: 2, t: "We strip", b: "Wallet, IP, device, user ID" },
    { n: 3, t: "One shared key", b: "Your request looks like everyone's" },
    { n: 4, t: "Zero retention", b: "Answered, then forgotten", good: true },
  ];
  return (
    <Section id="strip">
      <Head
        eyebrow="Identity stripping"
        title="strip who you are. keep what you ask"
        body={`The model needs your question to answer it. It doesn't need to know who asked. ${BRAND.name} removes everything that points back to you before the request leaves our server.`}
        extra={<span className="mono-tag !border-[var(--accent)]/30 !bg-[rgba(125,251,216,0.06)] !text-[var(--accent)]">Every request</span>}
      />
      <div className="mt-12 grid gap-2 md:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 80} className="card relative flex items-center gap-3 !rounded-2xl px-4 py-3.5">
            <span className={`grid size-8 place-items-center rounded-lg font-mono text-[12px] ${s.good ? "bg-[rgba(110,231,160,0.1)] text-[var(--good)]" : "bg-[rgba(125,251,216,0.08)] text-[var(--accent)]"}`}>{s.n}</span>
            <div>
              <div className={`text-[14.5px] font-semibold ${s.good ? "text-[var(--good)]" : ""}`}>{s.t}</div>
              <div className="text-[12.5px] text-[var(--ink-2)]">{s.b}</div>
            </div>
            {i < steps.length - 1 && <ChevronRight className="absolute top-1/2 -right-3 z-10 hidden size-4 -translate-y-1/2 text-[var(--ink-3)] md:block" />}
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-4">
        <Inspector />
      </Reveal>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: <Lock className="size-4" />, t: "Stripped on our server", b: "Identity is removed before any outside request is built. It never reaches a model provider." },
          { icon: <KeyRound className="size-4" />, t: "One key for everyone", b: "Every request uses the same provider key, so the provider can't group your questions." },
          { icon: <Database className="size-4" />, t: "Zero-retention providers", b: "Requests ask the router to use only providers that don't store or train on prompts." },
          { icon: <Laptop className="size-4" />, t: "Chats stay in your browser", b: "Your conversation history lives on your device. We keep only what billing needs." },
        ].map((c, i) => (
          <Reveal key={c.t} delay={i * 70} className="card p-5">
            <span className="grid size-9 place-items-center rounded-xl bg-[rgba(125,251,216,0.08)] text-[var(--accent)]">{c.icon}</span>
            <div className="mt-4 text-[16px] font-semibold tracking-[-0.01em]">{c.t}</div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-2)]">{c.b}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="card mt-4 flex gap-4 p-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[rgba(200,255,240,0.05)]">
          <Info className="size-4" />
        </span>
        <div>
          <div className="text-[16px] font-semibold">What stripping can't hide</div>
          <p className="mt-1 max-w-3xl text-[14px] leading-relaxed text-[var(--ink-2)]">
            The model reads your question to answer it. If you paste your own wallet address or name into the question, that text goes with it. Stripping covers who sent the request, not what you choose to write.
          </p>
        </div>
      </Reveal>
    </Section>
  );
}

/* ---------- Tools ---------- */

/** Token check preview for the project's own token. Shows once the backend publishes a contract address. */
function CaTokenCard() {
  const { ca } = useLive();
  if (ca) return <TokenRiskCard key={ca} address={ca} />;
  return (
    <div className="rounded-[10px] border border-dashed border-[var(--line)] px-6 py-14 text-center">
      <p className="font-medium">Token check goes live with the token</p>
      <p className="mt-2 text-sm text-[var(--ink-2)]">The report appears here as soon as the contract address is published.</p>
    </div>
  );
}

const TOOLS = [
  { name: "hl_market", title: "Market snapshot", body: "Price, open interest, volume and funding for any Hyperliquid perp.", ask: "Give me a HYPE snapshot", card: <MarketCard coin="HYPE" /> },
  { name: "hl_funding_history", title: "Funding history", body: "Hourly funding with streaks and annualised rates, so a flip is obvious.", ask: "Has BTC funding flipped this week?", card: <FundingCard coin="BTC" /> },
  { name: "hl_positions", title: "Largest positions", body: "Who is positioned, at what leverage, and where they get liquidated.", ask: "Who's big on ETH right now?", card: <PositionsCard coin="ETH" rows={5} /> },
  { name: "ely_token", title: "Token check", body: `Seven on-chain checks for any ${BRAND.chain} launchpad token.`, ask: "Is this token safe?", card: <CaTokenCard /> },
];

function Tools() {
  const [sel, setSel] = useState(0);
  return (
    <Section id="tools">
      <Head
        eyebrow="Live tools"
        title="real data, not memory"
        body="Answers are built from read-only tools that pull live data from Hyperliquid and Elysium. The raw data sits next to every answer, so you can check it yourself."
        extra={<span className="mono-tag !border-[var(--good)]/30 !text-[var(--good)]">Read-only</span>}
      />
      <Reveal className="card mt-12 grid overflow-hidden lg:grid-cols-[1fr_1.1fr]">
        <div className="border-b border-[var(--line)] p-3 lg:border-r lg:border-b-0">
          {TOOLS.map((t, i) => (
            <button
              key={t.name}
              type="button"
              onClick={() => setSel(i)}
              onMouseEnter={() => setSel(i)}
              className={`group flex w-full items-start gap-4 rounded-2xl p-4 text-left transition-colors ${sel === i ? "bg-[rgba(125,251,216,0.06)]" : "hover:bg-[rgba(200,255,240,0.03)]"}`}
            >
              <span className={`mt-0.5 font-mono text-[11px] ${sel === i ? "text-[var(--accent)]" : "text-[var(--ink-3)]"}`}>0{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[17px] font-semibold tracking-[-0.02em]">{t.title}</span>
                  <code className="rounded bg-[rgba(200,255,240,0.05)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-2)]">{t.name}</code>
                </div>
                <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink-2)]">{t.body}</p>
                <div className={`grid transition-all duration-300 ${sel === i ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden">
                    <Link to="/app" className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-2)] bg-[var(--raise)] px-3 py-1 text-[12.5px]">
                      Try “{t.ask}”
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="bg-[rgba(3,6,8,0.85)] p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-between font-mono text-[10.5px] tracking-[0.16em] text-white/45 uppercase">
            <span className="flex items-center gap-2">
              <span className="flex gap-1">
                <span className="size-2 rounded-full bg-[rgba(255,255,255,0.15)]" />
                <span className="size-2 rounded-full bg-[rgba(255,255,255,0.15)]" />
                <span className="size-2 rounded-full bg-[rgba(255,255,255,0.15)]" />
              </span>
              {TOOLS[sel].name}
            </span>
            <span>live</span>
          </div>
          <div key={sel} className="specimen-in">
            {TOOLS[sel].card}
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

/* ---------- Receipts ---------- */

function Receipts() {
  const [mi, setMi] = useState(0);
  const [tin, setTin] = useState(1800);
  const [tout, setTout] = useState(420);
  const models = useModels();
  const m = models[mi] ?? models[0] ?? { inputPer1M: 0, outputPer1M: 0 };
  const inCost = (tin * m.inputPer1M) / 1e6;
  const outCost = (tout * m.outputPer1M) / 1e6;
  const total = inCost + outCost;
  const share = total > 0 ? inCost / total : 0.5;

  return (
    <Section id="receipts">
      <Head eyebrow="Receipts" title="don't trust the bill. check it" body="Every answer carries the provider's generation ID, exact token counts and cost. One click puts OpenRouter's own record next to ours." />
      <Reveal className="card mt-12 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--line)] px-5 py-4">
          <span className="grid size-9 place-items-center rounded-xl bg-[rgba(125,251,216,0.1)] text-[var(--accent)]">
            <Receipt className="size-4.5" />
          </span>
          <b className="text-[17px] tracking-[-0.02em]">Receipt calculator</b>
          <span className="mono-tag ml-auto">Provider list prices</span>
        </div>
        <div className="grid lg:grid-cols-[1fr_1fr_1fr]">
          <div className="space-y-6 border-b border-[var(--line)] p-5 lg:border-r lg:border-b-0">
            <div>
              <div className="eyebrow !text-[10px]">Model</div>
              <div className="mt-3 grid gap-1.5">
                {models.map((x, i) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setMi(i)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-[13.5px] transition-colors ${mi === i ? "border-[var(--accent)] bg-[rgba(125,251,216,0.05)]" : "border-[var(--line)] bg-[var(--raise)] hover:border-[var(--line-2)]"}`}
                  >
                    <span className="font-medium">{x.name}</span>
                    <span className="font-mono text-[10.5px] text-[var(--ink-3)]">
                      ${+x.inputPer1M.toPrecision(3)} / ${+x.outputPer1M.toPrecision(3)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-[13.5px] font-medium">Tokens in</span>
                <span className="num font-mono text-[18px] font-semibold">{tin.toLocaleString()}</span>
              </div>
              <Range label="Tokens in" value={tin} min={200} max={20000} step={100} onChange={setTin} />
              <div className="flex justify-between font-mono text-[10.5px] text-[var(--ink-3)]">
                <span>200</span>
                <span>20,000</span>
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-[13.5px] font-medium">Tokens out</span>
                <span className="num font-mono text-[18px] font-semibold">{tout.toLocaleString()}</span>
              </div>
              <Range label="Tokens out" value={tout} min={50} max={4000} step={10} onChange={setTout} />
              <div className="flex justify-between font-mono text-[10.5px] text-[var(--ink-3)]">
                <span>50</span>
                <span>4,000</span>
              </div>
            </div>
          </div>

          <div className="border-b border-[var(--line)] p-5 lg:border-r lg:border-b-0">
            <div className="eyebrow !text-[10px]">This answer costs</div>
            <div className="num mt-3 text-[clamp(2.8rem,5vw,3.8rem)] leading-none font-extrabold tracking-[-0.05em] text-[var(--good)]">
              ${total < 0.01 ? total.toFixed(4) : total.toFixed(3)}
            </div>
            <div className="mt-2 text-[13px] text-[var(--ink-2)]">Billed at the provider's reported cost, itemised below.</div>
            <div className="mt-6 flex h-8 overflow-hidden rounded-lg font-mono text-[10.5px] text-[var(--bg)]">
              <div className="flex items-center bg-[var(--accent)] px-2 transition-[width] duration-300" style={{ width: `${Math.max(12, share * 100)}%` }}>
                in
              </div>
              <div className="flex flex-1 items-center bg-[var(--ink)] px-2">out</div>
            </div>
            <div className="mt-4 space-y-2 text-[13.5px]">
              <div className="flex justify-between">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[var(--accent)]" />
                  Input · ${+m.inputPer1M.toPrecision(3)}/M
                </span>
                <span className="num font-mono">${inCost.toFixed(5)}</span>
              </div>
              <div className="flex justify-between">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[var(--ink)]" />
                  Output · ${+m.outputPer1M.toPrecision(3)}/M
                </span>
                <span className="num font-mono">${outCost.toFixed(5)}</span>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="eyebrow !text-[10px]">Verify with OpenRouter</div>
            <ol className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-[var(--ink-2)]">
              {[
                "Every answer in the app ends with a receipt: model, tokens in and out, cost, and OpenRouter's generation ID.",
                "Press Verify on the receipt. The server fetches OpenRouter's own record for that generation ID.",
                "Model, token counts, cost and the answer's SHA-256 are compared field by field, and any mismatch is named.",
              ].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[rgba(125,251,216,0.1)] font-mono text-[11px] text-[var(--accent)]">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <Link to="/app" className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] text-[13.5px] font-semibold text-[var(--bg)] transition-colors hover:bg-[var(--accent)]">
              Try it in the app <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

/* ---------- Pricing ---------- */

function Pricing() {
  const [perDay, setPerDay] = useState(20);
  const [mi, setMi] = useState(0);
  const { models } = useCatalog();
  const allowance = useAllowance();
  const picked = models[mi] ?? models[0];
  const markup = allowance?.markupPct ?? 0;
  // What a paid answer costs: the provider's price plus our markup. Holder tiers lower it further (see the tiers below).
  const per = picked ? paidPrice(estimateCost(picked, ""), markup, 0) : 0;
  const month = per * perDay * 30;
  const free = allowance ? `${allowance.limit} free answers a day, then top up` : "Free answers every day, then top up";
  return (
    <Section id="pricing">
      <Head eyebrow="Pricing" title="pay per answer. see every cent" body={`No subscription. ${free} with HYPE on ${BRAND.chain}. A paid answer costs the provider's price${allowance ? ` plus ${markup}%` : ""}, and every answer comes with a receipt showing the provider's reported token count and cost.`} />
      <Reveal className="card mt-12 grid overflow-hidden lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6 border-b border-[var(--line)] p-6 lg:border-r lg:border-b-0">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-[14px] font-medium">Questions a day</span>
              <span className="num font-mono text-[20px] font-semibold">{perDay}</span>
            </div>
            <Range label="Questions a day" value={perDay} min={1} max={150} onChange={setPerDay} />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {models.map((x, i) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setMi(i)}
                className={`rounded-xl border px-2 py-2.5 text-[12.5px] font-medium transition-colors ${mi === i ? "border-[var(--accent)] bg-[rgba(125,251,216,0.05)] text-[var(--ink)]" : "border-[var(--line)] bg-[var(--raise)] text-[var(--ink-2)]"}`}
              >
                {x.name}
              </button>
            ))}
          </div>
          <div className="rounded-2xl bg-[rgba(200,255,240,0.035)] p-5">
            <div className="eyebrow !text-[10px]">About a month</div>
            <div className="num mt-2 text-[56px] leading-none font-extrabold tracking-[-0.05em]">
              ${month < 10 ? month.toFixed(2) : month.toFixed(0)}
            </div>
            <div className="mt-2 font-mono text-[12px] text-[var(--ink-2)]">
              ≈ ${per.toFixed(4)} per answer · {perDay * 30} answers
            </div>
          </div>
        </div>
        <div className="p-2">
          <table className="w-full text-left">
            <thead>
              <tr className="font-mono text-[10px] tracking-[0.14em] text-[var(--ink-3)] uppercase">
                <th className="px-4 py-3 font-normal">Model</th>
                <th className="px-4 py-3 text-right font-normal">In / 1M</th>
                <th className="px-4 py-3 text-right font-normal">Out / 1M</th>
                <th className="px-4 py-3 text-right font-normal">Typical</th>
              </tr>
            </thead>
            <tbody>
              {models.map((x, i) => (
                <tr key={x.id} className={`border-t border-[var(--line)] transition-colors ${mi === i ? "bg-[rgba(125,251,216,0.04)]" : ""}`}>
                  <td className="px-4 py-4">
                    <div className="text-[15px] font-semibold">{x.name}</div>
                    <div className="text-[12px] text-[var(--ink-3)]">
                      {x.provider} · {x.tag}
                    </div>
                  </td>
                  <td className="num px-4 py-4 text-right font-mono text-[13.5px]">${x.inputPer1M.toFixed(2)}</td>
                  <td className="num px-4 py-4 text-right font-mono text-[13.5px]">${x.outputPer1M.toFixed(2)}</td>
                  <td className="num px-4 py-4 text-right font-mono text-[13.5px] text-[var(--ink-2)]">${paidPrice(estimateCost(x, ""), markup, 0).toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 pt-2 pb-4 text-[12px] text-[var(--ink-3)]">Typical answer: about 320 tokens in and 250 out, at live OpenRouter prices{allowance ? ` plus the ${markup}% markup` : ""}. $ELQ holders pay less, see below. The receipt on each answer shows the exact figure.</p>
        </div>
      </Reveal>
    </Section>
  );
}

/* ---------- Token ---------- */

const TIER_ACCENT: Record<string, string> = { base: "var(--ink-3)", holder: "var(--accent)", pro: "#f5c76a" };

function Token() {
  const allowance = useAllowance();
  const { models } = useCatalog();
  const status = useTokenStatus();
  const { ca } = useLive();
  const symbol = allowance?.holding.symbol ?? BRAND.ticker;
  const markup = allowance?.markupPct ?? 0;
  const tiers = allowance?.tiers ?? [];
  const everyday = models.find((m) => !m.premium);
  const premium = models.find((m) => m.premium);
  const provider = everyday ? estimateCost(everyday, "") : 0;
  const top = tiers.length - 1;

  return (
    <Section id="token">
      <Head
        eyebrow={`$${symbol}`}
        title={<>hold <span className="normal-case">${symbol}</span>. pay less</>}
        body={`Holding $${symbol} in the wallet you sign in with gives you more free answers a day, a discount on paid answers and access to the premium model. No staking, no lock-up, and your tokens never leave your wallet.`}
        extra={
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] tracking-[0.12em] uppercase ${
              status === "live" ? "border-[var(--good)]/40 text-[var(--good)]" : status === "pending" ? "border-[#e5b34a]/40 text-[#e5b34a]" : "border-[var(--line)] text-[var(--ink-3)]"
            }`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {status === "live" ? "Live" : status === "pending" ? "Launching soon" : "Checking"}
          </span>
        }
      />

      <Reveal className="mt-12 grid gap-4 md:grid-cols-3">
        {(tiers.length ? tiers : [null, null, null]).map((t, i) => {
          const color = TIER_ACCENT[t?.id ?? "base"] ?? TIER_ACCENT.base;
          const price = t && everyday ? paidPrice(provider, markup, t.discountPct) : null;
          return (
            <div
              key={t?.id ?? i}
              className="card relative flex flex-col overflow-hidden p-6"
              style={i === top && t ? { borderColor: `color-mix(in srgb, ${color} 45%, transparent)` } : undefined}
            >
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)`, opacity: t ? 0.8 : 0.2 }} />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.16em] uppercase" style={{ color }}>
                  {t?.name ?? "—"}
                </span>
                {t?.premiumModels && <span className="rounded-full border border-[#f5c76a]/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.1em] text-[#f5c76a] uppercase">Premium models</span>}
              </div>
              <div className="num mt-5 text-[34px] leading-none font-extrabold tracking-[-0.04em]">
                {t ? (t.minElq === 0 ? "Free" : elq(t.minElq, symbol)) : "…"}
              </div>
              <div className="mt-1.5 text-[12.5px] text-[var(--ink-3)]">{t ? (t.minElq === 0 ? "No holding needed" : "held in your wallet") : "Loading tiers"}</div>

              <dl className="mt-6 space-y-3 border-t border-[var(--line)] pt-5 text-[14px]">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[var(--ink-2)]">Free answers a day</dt>
                  <dd className="num font-mono text-[18px] font-semibold">{t?.freePrompts ?? "—"}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[var(--ink-2)]">Paid answers</dt>
                  <dd className="num font-mono text-[18px] font-semibold">{t ? (t.discountPct > 0 ? `${t.discountPct}% off` : "Standard") : "—"}</dd>
                </div>
                {everyday && (
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[var(--ink-2)]">One {everyday.name} answer</dt>
                    <dd className="num font-mono text-[14px] text-[var(--ink-2)]">{price !== null ? `≈ $${price.toFixed(5)}` : "—"}</dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[var(--ink-2)]">{premium?.name ?? "Premium model"}</dt>
                  <dd>{t ? t.premiumModels ? <Check className="size-4 text-[var(--good)]" aria-label="Included" /> : <Lock className="size-3.5 text-[var(--ink-3)]" aria-label="Locked" /> : "—"}</dd>
                </div>
              </dl>
            </div>
          );
        })}
      </Reveal>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Reveal className="card p-6">
          <div className="eyebrow !text-[10px]">How a paid answer is priced</div>
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3 font-mono text-[13px]">
            <span className="rounded-lg border border-[var(--line)] bg-[var(--raise)] px-3 py-2">Provider cost</span>
            <span className="text-[var(--ink-3)]">+</span>
            <span className="rounded-lg border border-[var(--line)] bg-[var(--raise)] px-3 py-2">{allowance ? `${markup}%` : "…"} markup</span>
            <span className="text-[var(--ink-3)]">−</span>
            <span className="rounded-lg border border-[rgba(125,251,216,0.35)] bg-[rgba(125,251,216,0.06)] px-3 py-2 text-[var(--accent)]">tier discount</span>
          </div>
          <p className="mt-5 text-[14.5px] leading-relaxed text-[var(--ink-2)]">
            Free answers are used first. Once they run out, each answer is charged to your deposit balance at the provider's real cost for that answer. Every receipt shows both numbers: what the provider reported, and what you were charged.
          </p>
        </Reveal>

        <Reveal className="card p-6">
          <div className="eyebrow !text-[10px]">What it is, and what it isn't</div>
          <ul className="mt-5 space-y-3 text-[14px]">
            {[
              [true, "A perk for using the product: more free answers, lower prices, premium models."],
              [true, "Read from your wallet's public balance. Your tier is never sent to the model provider."],
              [false, "Not staking, and nothing is locked. Sell it and the perks go with it."],
              [false, "Not a revenue share, yield or promise of price. The free tier stays free."],
            ].map(([yes, text]) => (
              <li key={text as string} className="flex items-start gap-3 text-[var(--ink-2)]">
                {yes ? <Check className="mt-0.5 size-4 shrink-0 text-[var(--good)]" /> : <X className="mt-0.5 size-4 shrink-0 text-[var(--ink-3)]" />}
                {text as string}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <Reveal className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[rgba(200,255,240,0.025)] px-5 py-4">
        <div className="flex items-center gap-3 font-mono text-[12.5px] text-[var(--ink-2)]">
          <span className="tracking-[0.18em] text-[var(--ink-3)] uppercase">CA</span>
          <span className="text-[var(--ink)]">{ca ?? "Published at launch"}</span>
        </div>
        <Link to="/app" className="btn-plain !h-9 !text-[13px]">
          Check your tier in the app
          <ArrowRight className="size-4" />
        </Link>
      </Reveal>
    </Section>
  );
}

/* ---------- Security ---------- */

const LOGGER = `// server/index.ts: the only request log we keep
app.use("/api/*", async (c, next) => {
  const started = performance.now();
  await next();
  console.log(
    \`\${c.req.method} \${c.req.routePath} \${c.res.status} \` +
    \`\${Math.round(performance.now() - started)}ms\`,
  );
});
// Never query strings, bodies or client addresses.`;

function Security() {
  const data = [
    { what: "Your question", where: "Model provider, zero retention", who: "Read to answer, then dropped", tone: "neutral" },
    { what: "Wallet address", where: `${BRAND.name} billing only`, who: "Never sent upstream", tone: "good" },
    { what: "IP address and device", where: "Dropped at our server", who: "Never logged, never sent", tone: "good" },
    { what: "Chat history", where: "Your browser", who: "Only you", tone: "good" },
    { what: "Receipts", where: `${BRAND.name} database`, who: "Model, tokens, cost, time, generation ID", tone: "neutral" },
  ];
  return (
    <Section id="security">
      <Head eyebrow="Security & transparency" title="trust nothing. verify everything" body={`${BRAND.name} is built to be checked, not believed. Here is where each piece of your data goes, and the exact line that decides what our server logs.`} />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          { k: "Prompts stored", v: "None", s: "Not on our servers, not by the provider" },
          { k: "Server request log", v: "Route · status · ms", s: "No bodies, queries or addresses" },
          { k: "Trading access", v: "None", s: `Tools are read-only. ${BRAND.name} can't sign or trade` },
        ].map((c, i) => (
          <Reveal key={c.k} delay={i * 70} className="card p-5">
            <div className="eyebrow !text-[10px]">{c.k}</div>
            <div className="mt-3 text-[28px] font-bold tracking-[-0.03em]">{c.v}</div>
            <div className="mt-1 text-[13.5px] text-[var(--ink-2)]">{c.s}</div>
          </Reveal>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Reveal className="card overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4 text-[16px] font-semibold">Where your data goes</div>
          <div className="stagger">
            {data.map((d, i) => (
              <div key={d.what} style={{ "--i": i } as CSSProperties} className="grid grid-cols-[1fr_1fr] gap-4 border-b border-[var(--line)] px-5 py-3.5 text-[13.5px] last:border-b-0 sm:grid-cols-[0.9fr_1fr_1fr]">
                <span className="font-semibold">{d.what}</span>
                <span className="text-[var(--ink-2)]">{d.where}</span>
                <span className={`max-sm:col-span-2 ${d.tone === "good" ? "text-[var(--good)]" : "text-[var(--ink-2)]"}`}>{d.who}</span>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal delay={100} className="code-panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
            <span className="flex items-center gap-2 font-mono text-[11.5px] text-white/60">
              <span className="flex gap-1">
                <span className="size-2 rounded-full bg-[rgba(255,255,255,0.15)]" />
                <span className="size-2 rounded-full bg-[rgba(255,255,255,0.15)]" />
                <span className="size-2 rounded-full bg-[rgba(255,255,255,0.15)]" />
              </span>
              server/index.ts
            </span>
            <span className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-[9.5px] tracking-[0.14em] text-white/60 uppercase">In production</span>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-[1.8]">
            {LOGGER.split("\n").map((line, i) => (
              <div key={i} className="flex gap-4">
                <span className="w-4 shrink-0 text-right text-white/25 select-none">{i + 1}</span>
                <span className={line.trim().startsWith("//") ? "text-[#7c7a74]" : "text-[#d8d6d0]"}>{line}</span>
              </div>
            ))}
          </pre>
        </Reveal>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { t: "Read-only by design", b: "Every tool reads public market or contract data. None can sign, approve or trade." },
          { t: "Plain top-ups", b: "Credit is a direct transfer to the vault on Elysium. No contract approvals." },
          { t: "Sign-in without passwords", b: "Your wallet signs a one-time message. No email, no password to leak." },
          { t: "Honest limits", b: "The provider reads your question. Don't paste anything into it you wouldn't share." },
        ].map((c, i) => (
          <Reveal key={c.t} delay={i * 70} className="card p-5">
            <Check className="size-4 text-[var(--good)]" />
            <div className="mt-3 text-[15.5px] font-semibold">{c.t}</div>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-2)]">{c.b}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

/* ---------- FAQ, closing, footer ---------- */

const FAQ: [string, ReactNode][] = [
  [`What is ${BRAND.name}?`, <>A private AI copilot for Hyperliquid and {BRAND.chain} traders. It answers with <b>live market data</b>, strips your identity from every request, and shows a <b>receipt</b> for every answer.</>],
  ["Is it really private?", <>Privacy covers <b>who you are</b>, not what you write. The model reads your question to answer it. Your wallet, IP and device are removed first, the request uses one shared key, and only zero-retention providers are used.</>],
  ["Can it trade for me?", <>No. Every tool is <b>read-only</b>. {BRAND.name} can read markets, positions and contracts, but it can't sign transactions or place orders.</>],
  ["Where are my chats kept?", <>In <b>your browser</b>. Our servers record only what billing needs: model, token counts, cost, time and the provider's generation ID.</>],
  ["How do I pay?", <>Connect a wallet and deposit HYPE on {BRAND.chain}. The balance is prepaid credit: each answer is charged at the provider's price plus a small markup, after your free answers for the day. You can try a few questions without a wallet.</>],
  [`What does ${BRAND.ticker} do?`, <>Holding ${BRAND.ticker} in the wallet you sign in with raises your daily free answers, discounts paid answers and unlocks the premium model. It isn't staking, there is no lock-up, and it isn't a revenue share. <a href="#token" className="text-[var(--accent)] underline-offset-4 hover:underline">See the tiers</a>.</>],
  ["Is this financial advice?", <>No. Answers summarise public data, and the raw tool data is shown with every answer so you can check it yourself.</>],
];

function Faq() {
  return (
    <Section id="faq">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <Head eyebrow="FAQ" title="asked and answered" body={`How ${BRAND.name} works, in plain words.`} />
        <Reveal className="card overflow-hidden">
          {FAQ.map(([q, a], i) => (
            <details key={q} className="group border-b border-[var(--line)] last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4.5 [&::-webkit-details-marker]:hidden">
                <span className="font-mono text-[11px] text-[var(--accent)]">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[16px] font-semibold tracking-[-0.01em]">{q}</span>
                <Plus className="ml-auto size-4 shrink-0 text-[var(--ink-3)] transition-transform group-open:rotate-45" />
              </summary>
              <p className="fade-in px-5 pb-5 pl-[52px] text-[14.5px] leading-relaxed text-[var(--ink-2)]">{a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}

function Closing() {
  return (
    <Section className="!pt-8">
      <Reveal className="card relative overflow-hidden px-6 py-16 text-center md:py-20">
        <div className="eyebrow justify-center">Ready when you are</div>
        <h2 className="mega ghost-text mt-5 text-[clamp(3rem,8vw,6.5rem)]">
          ask anything,
          <br />
          unseen<span className="dot" />
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-[var(--ink-2)]">Live market data in every answer, your identity stripped from every request, and a receipt you can check.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/app" className="btn-accent group">
            Open the app
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="mt-5 flex items-center justify-center gap-3 text-[13.5px] text-[var(--ink-2)]">
          <a href={BRAND.x} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--ink)]">
            <XIcon className="size-3.5" />
            Follow on X
          </a>
          <span className="text-[var(--ink-3)]">·</span>
          <a href={BRAND.telegram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--ink)]">
            <TelegramIcon className="size-4" />
            Join Telegram
          </a>
        </div>
        <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--line)] md:grid-cols-4">
          {[
            ["Chain", String(BRAND.chainId)],
            ["Prompts stored", "0"],
            ["Identity fields sent", "0"],
            ["Trading access", "None"],
          ].map(([k, v]) => (
            <div key={k} className="bg-[var(--raise)] px-4 py-4 text-left">
              <div className="font-mono text-[10px] tracking-[0.14em] text-[var(--ink-3)] uppercase">{k}</div>
              <div className="mt-1 text-[22px] font-bold tracking-[-0.03em]">{v}</div>
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}

function Footer() {
  return (
    <footer className="relative border-t border-[var(--line)] bg-[#05070a]/90 backdrop-blur-sm">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-8 text-[#f1fffb] drop-shadow-[0_0_10px_rgba(125,251,216,0.6)]" />
            <span className="text-[20px] font-bold tracking-[-0.04em] lowercase">{BRAND.name}</span>
          </div>
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[var(--ink-2)]">Private AI for Hyperliquid and {BRAND.chain} traders. Live data in, identity out, a receipt on every answer.</p>
          <SocialLinks className="mt-5" />
          <CaBadge compact className="mt-4 max-w-full" />
        </div>
        {[
          ["Product", [["Identity stripping", "#strip"], ["Live tools", "#tools"], ["Receipts", "#receipts"], ["Pricing", "#pricing"], ["$ELQ tiers", "#token"]]],
          ["Trust", [["Security", "#security"], ["FAQ", "#faq"], ["Where data goes", "#security"]]],
          ["Use it", [["Open the app", "/app"]]],
        ].map(([title, links]) => (
          <div key={title as string}>
            <div className="font-mono text-[10.5px] tracking-[0.18em] text-[var(--ink-3)] uppercase">{title as string}</div>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {(links as string[][]).map(([label, href]) => (
                <li key={label}>
                  {href.startsWith("#") ? (
                    <a href={href} className="text-[var(--ink-2)] hover:text-[var(--ink)]">
                      {label}
                    </a>
                  ) : (
                    <Link to={href} className="text-[var(--ink-2)] hover:text-[var(--ink)]">
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto max-w-[1200px] overflow-hidden px-5">
        <div aria-hidden="true" className="mega -mb-[0.18em] text-[23vw] text-[rgba(200,255,240,0.06)] select-none xl:text-[270px]">
          {BRAND.name.toLowerCase()}
          <span className="dot" />
        </div>
      </div>
      <div className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-5 font-mono text-[11px] text-[var(--ink-3)]">
          <span>© 2026 {BRAND.name}</span>
          <span>
            {BRAND.chain} mainnet · chain {BRAND.chainId}
          </span>
          <span>Read-only market data · Not financial advice</span>
          <a href={BRAND.x} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--ink)]">
            X
          </a>
          <a href={BRAND.telegram} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--ink)]">
            Telegram
          </a>
          <a href="#top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="ml-auto hover:text-[var(--ink)]">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}

import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Link2, ScanSearch } from "lucide-react";
import { Atmosphere } from "../components/Atmosphere";
import { CheckIcon, TokenRiskCard } from "../components/chat/cards";
import { Logo } from "../components/Logo";
import { Badge, Button, ButtonLink } from "../components/ui";
import { BRAND } from "../lib/brand";
import { useCa } from "../lib/live";

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

const METHOD = [
  ["Supply fixed", "Whether the contract contains a mint function, and whether anyone can call it."],
  ["Upgradeable code", "Whether the token is a proxy whose code can be replaced."],
  ["Owner powers", "Whether an owner remains, and which admin functions they could call."],
  ["Liquidity", "Share of supply held by pools, lockers and other contracts."],
  ["Holder concentration", "Share held by the 10 largest wallets, excluding pools and contracts."],
  ["Launch sniping", "How much supply wallets bought in the first 30 seconds after launch."],
  ["Creator selling", "How much of the creator's opening buy has since been sold or moved."],
] as const;

export default function TokenCheck() {
  const { address: routeAddress } = useParams();
  const ca = useCa();
  const address = routeAddress ?? ca ?? "";
  const nothingYet = !routeAddress && !ca;
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const valid = ADDRESS_RE.test(address);

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = input.trim();
    if (!ADDRESS_RE.test(value)) {
      setError("Enter a full contract address: 0x followed by 40 hex characters.");
      return;
    }
    setError(null);
    setInput("");
    navigate(`/token/${value.toLowerCase()}`);
  }

  return (
    <div className="relative min-h-full">
      <Atmosphere />
      <header className="relative z-10 border-b border-white/8 bg-bg/60 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-5">
          <Logo />
          <Badge dot tone="up" className="hidden sm:inline-flex">
            Live from {BRAND.chain}
          </Badge>
          <ButtonLink to="/app" variant="outline" size="md" className="ml-auto h-8">
            Ask about this token
          </ButtonLink>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-5 py-12">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
          <ArrowLeft className="size-4" />
          Home
        </Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.16em] text-muted uppercase">
              <span className="size-[6px] rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
              Read-only report
            </p>
            <h1 className="mega ghost-text text-[64px]">
              token check<span className="dot" />
            </h1>
            <p className="mt-2 max-w-xl text-muted">
              Seven on-chain checks for any {BRAND.chain} token, read live from the chain. Read-only, no wallet needed.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            }}
          >
            <Link2 className="size-4" />
            {copied ? "Link copied" : "Share this report"}
          </Button>
        </div>

        <form onSubmit={submit} className="mt-8">
          <div className="flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Contract address</span>
              <ScanSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste a token contract address (0x…)"
                spellCheck={false}
                aria-invalid={!!error}
                className="glass h-11 w-full rounded-md pr-3 pl-9 font-mono text-sm placeholder:font-sans placeholder:text-faint focus:border-accent/60 focus:outline-none"
              />
            </label>
            <Button type="submit" variant="primary" size="lg" className="!rounded-full px-6 shadow-[0_0_22px_-4px_rgba(125,251,216,0.7)]">
              Check
            </Button>
          </div>
          {error && <p className="mt-2 text-sm text-down">{error}</p>}
        </form>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          {valid ? (
            <TokenRiskCard key={address} address={address} full />
          ) : (
            <div className="rounded-[10px] border border-dashed border-line-2 px-6 py-16 text-center">
              <p className="font-medium">{nothingYet ? "The contract address isn't published yet." : "That isn't a valid contract address."}</p>
              <p className="mt-2 text-sm text-muted">{nothingYet ? "Paste any token address above to check it." : "Addresses are 0x followed by 40 hex characters."}</p>
            </div>
          )}
          <aside className="space-y-4">
            <div className="glass rounded-[12px] p-5">
              <h2 className="label">How the checks work</h2>
              <ul className="mt-4 space-y-3">
                {METHOD.map(([title, body]) => (
                  <li key={title} className="flex gap-3">
                    <CheckIcon status="ok" />
                    <div>
                      <div className="text-[13px] font-medium">{title}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-muted">{body}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs leading-relaxed text-faint">
              The score summarizes contract and holder checks. It doesn't predict price and isn't financial advice.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}

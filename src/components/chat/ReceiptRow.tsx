import { useState, type ReactNode } from "react";
import { ChevronDown, CircleCheck, CircleHelp, CircleX, LoaderCircle, ReceiptText } from "lucide-react";
import { CopyButton } from "../ui";
import { count, duration, shortHash } from "../../lib/format";
import { verifyReceipt, type Receipt, type Verification } from "../../lib/assistant";

type VerifyState = { status: "idle" | "checking" | "failed" } | Verification;

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** OpenRouter costs are fractions of a cent, so show enough digits to be exact. */
function cost(v: number | null): string {
  if (v === null) return "—";
  if (v === 0) return "$0";
  return `$${v < 0.01 ? v.toPrecision(3) : v.toFixed(4)}`;
}

export function ReceiptRow({ receipt, defaultOpen = false }: { receipt: Receipt; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [verify, setVerify] = useState<VerifyState>({ status: "idle" });
  const promptTokens = n(receipt.promptTokens);
  const completionTokens = n(receipt.completionTokens);
  const latency = n(receipt.latencyMs);
  const sources = Array.isArray(receipt.sources) ? receipt.sources : [];
  const billing = receipt.billing && (receipt.billing.mode === "free" || receipt.billing.mode === "paid") ? receipt.billing : null;
  const charged = billing ? n(billing.chargedUsd) : null;
  const discount = billing ? (n(billing.discountPct) ?? 0) : 0;
  const balanceAfter = billing ? n(billing.balanceUsd) : null;

  async function runVerify() {
    setOpen(true);
    setVerify({ status: "checking" });
    try {
      setVerify(await verifyReceipt(receipt));
    } catch {
      setVerify({ status: "failed" });
    }
  }

  const label =
    verify.status === "matched"
      ? "Matches OpenRouter"
      : verify.status === "mismatch"
        ? "Doesn't match"
        : verify.status === "unknown"
          ? "Can't verify this receipt"
          : verify.status === "failed"
            ? "Couldn't reach the server"
            : "Verify";

  return (
    <div className="fade-in overflow-hidden rounded-lg border border-line bg-panel/60">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-[12px]">
        <span className="flex items-center gap-1.5 text-muted">
          <ReceiptText className="size-3.5" />
          Receipt
        </span>
        <span className="text-fg">{receipt.modelName || receipt.modelId || "—"}</span>
        <span className="num font-mono text-muted">
          {promptTokens === null ? "—" : count(promptTokens)} in · {completionTokens === null ? "—" : count(completionTokens)} out
        </span>
        <span className="num font-mono text-fg" title="OpenRouter's reported cost for this answer">
          {cost(n(receipt.costUsd))}
        </span>
        {billing?.mode === "free" && (
          <span className="rounded-full border border-up/30 bg-up/10 px-2 text-[11px] text-up" title="Counted against your free answers. Nothing was charged.">
            Free answer
          </span>
        )}
        {billing?.mode === "paid" && charged !== null && (
          <span
            className="num rounded-full border border-accent/30 bg-accent/10 px-2 font-mono text-[11px] text-accent-2"
            title={discount > 0 ? `Charged to your balance, after a ${discount}% tier discount` : "Charged to your balance"}
          >
            Charged {cost(charged)}
          </span>
        )}
        {latency !== null && <span className="num font-mono text-faint">{duration(latency)}</span>}
        <span className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => void runVerify()}
            disabled={verify.status === "checking" || !receipt.generationId}
            className="inline-flex h-6 items-center gap-1.5 rounded px-2 text-[11px] text-accent-2 transition-colors hover:bg-accent/10 disabled:opacity-50"
          >
            {verify.status === "checking" ? (
              <LoaderCircle className="size-3 animate-spin" />
            ) : verify.status === "matched" ? (
              <CircleCheck className="size-3 text-up" />
            ) : verify.status === "mismatch" || verify.status === "failed" ? (
              <CircleX className="size-3 text-down" />
            ) : verify.status === "unknown" ? (
              <CircleHelp className="size-3 text-warn" />
            ) : null}
            {label}
          </button>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] text-muted transition-colors hover:bg-panel-2 hover:text-fg"
          >
            Details
            <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </span>
      </div>

      {open && (
        <dl className="grid gap-x-6 gap-y-2.5 border-t border-line px-3 py-3 text-[12px] sm:grid-cols-2">
          <Field label="Generation ID">
            <span className="truncate font-mono">{receipt.generationId || "—"}</span>
            {receipt.generationId && <CopyButton value={receipt.generationId} label="Copy generation ID" />}
          </Field>
          <Field label="SHA-256 of the answer">
            <span className="font-mono">{receipt.sha256 ? shortHash(receipt.sha256) : "—"}</span>
            {receipt.sha256 && <CopyButton value={receipt.sha256} label="Copy answer hash" />}
          </Field>
          <Field label="Model">
            <span className="truncate font-mono">{receipt.modelId || "—"}</span>
          </Field>
          {billing && (
            <Field label="Billing">
              <span className="num font-mono">
                {billing.mode === "free"
                  ? "Free answer, nothing charged"
                  : `${cost(charged)} charged${discount > 0 ? ` · ${discount}% tier discount` : ""}${balanceAfter !== null ? ` · balance ${cost(balanceAfter)}` : ""}`}
              </span>
            </Field>
          )}
          <Field label="Data sources">{sources.length ? sources.join(" · ") : "None, answered from the conversation"}</Field>
          <Field label="Stored">model · tokens · cost · time · ID</Field>
          <Field label="Never stored">
            <span className="text-up">prompt · answer · IP · device</span>
          </Field>
          {verify.status === "matched" && (
            <Notice tone="up" icon={<CircleCheck className="size-3.5" />}>
              OpenRouter's record matches the model, tokens, cost and answer hash.
            </Notice>
          )}
          {verify.status === "mismatch" && (
            <Notice tone="down" icon={<CircleX className="size-3.5" />}>
              Doesn't match{verify.failed.length ? `: ${verify.failed.join(", ")}` : "."}
            </Notice>
          )}
          {verify.status === "unknown" && (
            <Notice tone="warn" icon={<CircleHelp className="size-3.5" />}>
              Can't verify this receipt. The server no longer has a record of it, for example after a restart.
            </Notice>
          )}
        </dl>
      )}
    </div>
  );
}

function Notice({ tone, icon, children }: { tone: "up" | "down" | "warn"; icon: ReactNode; children: ReactNode }) {
  const style = tone === "up" ? "border-up/20 bg-up/[0.06] text-up" : tone === "down" ? "border-down/25 bg-down/[0.06] text-down" : "border-warn/25 bg-warn/[0.06] text-warn";
  return <div className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 sm:col-span-2 ${style}`}>{icon}{children}</div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-faint">{label}</dt>
      <dd className="mt-0.5 flex min-w-0 items-center gap-1 text-muted">{children}</dd>
    </div>
  );
}

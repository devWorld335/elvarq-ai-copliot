import { useSyncExternalStore } from "react";

/** Everything here comes from the server's `receipt` event. Nothing is computed in the browser. */
/** How this answer was paid for. `costUsd` on the receipt stays the provider's raw cost; this is what we charged. */
export type ReceiptBilling = {
  mode: "free" | "paid";
  chargedUsd: number;
  discountPct: number;
  balanceUsd: number | null;
};

export type Receipt = {
  modelId: string;
  modelName: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  billing?: ReceiptBilling;
  generationId: string;
  /** SHA-256 of the answer text. */
  sha256: string;
  sources: string[];
  latencyMs: number;
  createdAt: number;
};

export type ChatEvent =
  | { type: "start"; messageId: string }
  | { type: "delta"; id: string; text: string }
  | { type: "message"; role: string; text: string }
  | { type: "receipt"; receipt: Receipt }
  | { type: "finish"; finishReason: string; text?: string }
  | { type: "error"; errorText: string };

const HANDLED = new Set(["start", "delta", "message", "receipt", "finish", "error"]);

export const uid = () => Math.random().toString(36).slice(2, 10);

export class ChatError extends Error {
  code: string;
  /** HTTP status, 0 when the request never reached the server. */
  status: number;
  /** 402 only: the balance and the most the answer could have cost, in USD. */
  balanceUsd: number | null;
  maxCostUsd: number | null;
  constructor(code: string, message?: string, status = 0, extra: { balanceUsd?: number | null; maxCostUsd?: number | null } = {}) {
    super(message || "Something went wrong. Try again.");
    this.code = code;
    this.status = status;
    this.balanceUsd = extra.balanceUsd ?? null;
    this.maxCostUsd = extra.maxCostUsd ?? null;
  }
}

const finite = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

const firstNumber = (body: Record<string, unknown>, keys: string[]): number | null => {
  for (const key of keys) {
    const found = finite(body[key]);
    if (found !== null) return found;
  }
  return null;
};

/** Streams one answer as server-sent events. History is plain text: no wallet, no device details, no IDs. */
export async function streamChat(
  model: string | undefined,
  messages: { role: "user" | "assistant"; content: string }[],
  onEvent: (event: ChatEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(model ? { messages, model } : { messages }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ChatError("network", "Couldn't reach the server. Check your connection and try again.");
  }
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    throw new ChatError(
      typeof body.error === "string" ? body.error : `http_${res.status}`,
      typeof body.message === "string" ? body.message : undefined,
      res.status,
      {
        balanceUsd: firstNumber(body, ["balanceUsd", "balance"]),
        maxCostUsd: firstNumber(body, ["maxCostUsd", "maxUsd", "requiredUsd", "holdUsd", "neededUsd"]),
      },
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const handle = (line: string) => {
    if (!line.startsWith("data:")) return;
    let event: { type?: unknown };
    try {
      event = JSON.parse(line.slice(5).trim()) as { type?: unknown };
    } catch {
      return;
    }
    if (typeof event?.type === "string" && HANDLED.has(event.type)) onEvent(event as ChatEvent);
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach((line) => handle(line.replace(/\r$/, "")));
    }
    buffer += decoder.decode();
    if (buffer) handle(buffer.trim());
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ChatError("network", "The connection dropped before the answer finished.");
  }
}

/* ---------- Free answers ---------- */

/** One $ELQ holder tier. Thresholds, free answers and discounts all come from the server. */
export type Tier = {
  id: string;
  name: string;
  minElq: number;
  freePrompts: number;
  discountPct: number;
  premiumModels: boolean;
};

export type Billing = "free" | "paid" | "none";

export type Allowance = {
  remaining: number;
  used: number;
  limit: number;
  resetsAt: string | null;
  /** free: free answers come first. paid: charged to the deposit balance. none: neither is available. */
  billing: Billing | null;
  balanceUsd: number | null;
  markupPct: number;
  discountPct: number;
  tier: Tier | null;
  nextTier: Tier | null;
  tiers: Tier[];
  holding: { token: string | null; symbol: string; balance: number | null };
};

let allowance: Allowance | null = null;
const allowanceListeners = new Set<() => void>();

const num = finite;

function parseTier(raw: unknown): Tier | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  const minElq = num(t.minElq);
  const freePrompts = num(t.freePrompts);
  const discountPct = num(t.discountPct);
  if (typeof t.id !== "string" || typeof t.name !== "string" || minElq === null || freePrompts === null || discountPct === null) return null;
  return { id: t.id, name: t.name, minElq, freePrompts, discountPct, premiumModels: t.premiumModels === true };
}

/** Refetches the free-answer count, billing mode and $ELQ tier. Keeps the last known value if the request fails. */
export async function refreshAllowance(): Promise<void> {
  try {
    const res = await fetch("/api/chat/allowance", { credentials: "same-origin" });
    if (!res.ok) return;
    const body = (await res.json()) as Record<string, unknown>;
    const remaining = num(body.remaining);
    const used = num(body.used);
    const limit = num(body.limit);
    if (remaining === null || used === null || limit === null) return;
    const pricing = (body.pricing ?? {}) as Record<string, unknown>;
    const holding = (body.holding ?? {}) as Record<string, unknown>;
    allowance = {
      remaining,
      used,
      limit,
      resetsAt: typeof body.resetsAt === "string" ? body.resetsAt : null,
      billing: body.billing === "free" || body.billing === "paid" || body.billing === "none" ? body.billing : null,
      balanceUsd: num(body.balanceUsd),
      markupPct: num(pricing.markupPct) ?? 0,
      discountPct: num(pricing.discountPct) ?? 0,
      tier: parseTier(body.tier),
      nextTier: parseTier(body.nextTier),
      tiers: Array.isArray(body.tiers) ? body.tiers.map(parseTier).filter((t): t is Tier => t !== null) : [],
      holding: {
        token: typeof holding.token === "string" ? holding.token : null,
        symbol: typeof holding.symbol === "string" ? holding.symbol : "ELQ",
        balance: num(holding.balance),
      },
    };
    allowanceListeners.forEach((l) => l());
  } catch {
    // Offline: keep showing the last known numbers.
  }
}

let allowanceRequested = false;

/** null until the server answers. */
export function useAllowance(): Allowance | null {
  if (!allowanceRequested && typeof window !== "undefined") {
    allowanceRequested = true;
    void refreshAllowance();
  }
  return useSyncExternalStore(
    (l) => {
      allowanceListeners.add(l);
      return () => allowanceListeners.delete(l);
    },
    () => allowance,
  );
}

/* ---------- Receipt check ---------- */

export type Verification =
  | { status: "matched" }
  | { status: "unknown" }
  | { status: "mismatch"; failed: string[] };

/** Asks the server to compare this receipt with OpenRouter's record of the same generation. */
export async function verifyReceipt(receipt: Receipt): Promise<Verification> {
  const res = await fetch("/api/receipts/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({
      generationId: receipt.generationId,
      sha256: receipt.sha256,
      modelId: receipt.modelId,
      promptTokens: receipt.promptTokens,
      completionTokens: receipt.completionTokens,
      costUsd: receipt.costUsd,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { verified?: boolean; error?: string; matches?: Record<string, boolean> };
  if (body.verified === true) return { status: "matched" };
  if (body.error === "unknown_receipt") return { status: "unknown" };
  if (!res.ok && !body.matches) throw new Error(`verify ${res.status}`);
  const failed = Object.entries(body.matches ?? {})
    .filter(([, ok]) => ok === false)
    .map(([key]) => key);
  return { status: "mismatch", failed };
}

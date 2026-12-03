import { useSyncExternalStore } from "react";
import { createSiweMessage } from "viem/siwe";
import { BRAND } from "./brand";
import { refreshAllowance } from "./assistant";

type Eip1193 = { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };

export type Deposit = { txHash: string; asset: string; amount: string; usd: number; priceUsd: number | null; status: string; createdAt: string };
export type AccountSummary = { address: string; balanceUsd: number; deposits: Deposit[] };
export type DepositInfo = {
  enabled: boolean;
  chainId: number;
  vault: string | null;
  confirmations: number;
  assets: { symbol: string; address: string | null; decimals: number }[];
};

export type AccountState = {
  status: "checking" | "signed_out" | "signing_in" | "signed_in" | "unavailable";
  account: AccountSummary | null;
  error: string | null;
};

let state: AccountState = { status: "checking", account: null, error: null };
const listeners = new Set<() => void>();

function update(patch: Partial<AccountState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useAccount(): AccountState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

const ethereum = (): Eip1193 | undefined => (window as unknown as { ethereum?: Eip1193 }).ethereum;

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data;
}

export async function refreshAccount(): Promise<void> {
  // The tier and billing mode follow the session, so the allowance is re-read whenever the session is.
  void refreshAllowance();
  try {
    const res = await fetch("/api/me", { credentials: "same-origin" });
    if (res.status === 401) return update({ status: "signed_out", account: null });
    if (!res.ok) return update({ status: "unavailable", account: null });
    update({ status: "signed_in", account: (await res.json()) as AccountSummary, error: null });
  } catch {
    update({ status: "unavailable", account: null });
  }
}

const ERRORS: Record<string, string> = {
  no_wallet: "No browser wallet found. Install MetaMask or Rabby, then try again.",
  rejected: "Signature request was declined.",
  nonce_expired: "The sign-in request expired. Try again.",
  bad_signature: "The signature didn't match this wallet.",
  invalid_message: "This page isn't allowed to sign in.",
  rate_limited: "Too many attempts. Wait a minute and try again.",
  accounts_unavailable: "Sign-in is unavailable right now.",
};

export async function signIn(): Promise<void> {
  const wallet = ethereum();
  if (!wallet) return update({ error: ERRORS.no_wallet });
  update({ status: "signing_in", error: null });
  try {
    const [address] = (await wallet.request({ method: "eth_requestAccounts" })) as string[];
    const n = await post<{ nonce: string; domain: string; uri: string; chainId: number }>("/api/auth/nonce");
    const message = createSiweMessage({
      address: address as `0x${string}`,
      chainId: n.chainId,
      domain: window.location.host,
      nonce: n.nonce,
      uri: window.location.origin,
      version: "1",
      statement: `Sign in to ${BRAND.name}. This does not send a transaction or cost gas.`,
    });
    const signature = await wallet.request({ method: "personal_sign", params: [message, address] });
    await post("/api/auth/verify", { message, signature });
    await refreshAccount();
  } catch (error) {
    console.error("sign-in failed", error);
    const err = error as { code?: number; message?: string; shortMessage?: string };
    const key = err.code === 4001 ? "rejected" : (err.message ?? "");
    const detail = (err.shortMessage ?? err.message ?? "").split("\n")[0].slice(0, 90);
    update({ status: "signed_out", error: ERRORS[key] ?? (detail ? `Sign-in failed: ${detail}` : "Sign-in failed. Try again.") });
  }
}

export async function signOut(): Promise<void> {
  await post("/api/auth/logout").catch(() => undefined);
  update({ status: "signed_out", account: null, error: null });
  void refreshAllowance();
}

export const clearAccountError = () => update({ error: null });

export async function getDepositInfo(): Promise<DepositInfo | null> {
  const res = await fetch("/api/deposit-info").catch(() => null);
  return res?.ok ? ((await res.json()) as DepositInfo) : null;
}

/** Sends HYPE straight to the vault; the contract credits the sender. */
export async function sendHype(vault: string, chainId: number, amountHype: string): Promise<string> {
  const wallet = ethereum();
  if (!wallet) throw new Error(ERRORS.no_wallet);
  const [from] = (await wallet.request({ method: "eth_requestAccounts" })) as string[];
  await wallet.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${chainId.toString(16)}` }] });
  const [whole, frac = ""] = amountHype.trim().split(".");
  const wei = BigInt(whole || "0") * 10n ** 18n + BigInt((frac + "0".repeat(18)).slice(0, 18) || "0");
  return (await wallet.request({ method: "eth_sendTransaction", params: [{ from, to: vault, value: `0x${wei.toString(16)}` }] })) as string;
}

import type { Receipt } from "./assistant";

export type UserMessage = { id: string; role: "user"; text: string; createdAt: number };

export type AssistantMessage = {
  id: string;
  role: "assistant";
  modelId: string;
  text: string;
  phase: "waiting" | "streaming" | "done";
  receipt: Receipt | null;
  error: string | null;
  /** Set when the server refused the question for billing reasons: 402 means top up, 429 means sign in. */
  errorStatus?: number;
  /** 402 only: balance and the most the answer could have cost, in USD. */
  errorBalanceUsd?: number | null;
  errorMaxCostUsd?: number | null;
  createdAt: number;
};

export type ChatMessage = UserMessage | AssistantMessage;

export type Conversation = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
};

// v2 stored receipts and tool calls in a shape the server no longer sends.
const KEY = "elvarq.conversations.v3";

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as Conversation[];
    return list.map((c) => ({
      ...c,
      messages: c.messages.map((m) => (m.role === "assistant" && m.phase !== "done" ? { ...m, phase: "done", error: m.error ?? "This answer was interrupted." } : m)),
    }));
  } catch {
    return [];
  }
}

export function saveConversations(list: Conversation[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Storage can be full or disabled (private browsing); chats then live for this tab only.
  }
}

export function titleFrom(prompt: string): string {
  const clean = prompt.replace(/\s+/g, " ").trim();
  return clean.length > 46 ? `${clean.slice(0, 46)}…` : clean;
}

export function isBusy(conversation: Conversation | null): boolean {
  return !!conversation?.messages.some((m) => m.role === "assistant" && m.phase !== "done");
}

/** The text-only history sent with a question: earlier questions and finished answers, newest last. */
export function historyFor(conversation: Conversation | null, prompt: string): { role: "user" | "assistant"; content: string }[] {
  const past = (conversation?.messages ?? [])
    .filter((m) => (m.role === "user" ? true : m.phase === "done" && !m.error && m.text.trim().length > 0))
    .map((m) => ({ role: m.role, content: m.text }))
    .slice(-12);
  while (past.length && past[0].role !== "user") past.shift();
  return [...past, { role: "user", content: prompt }];
}

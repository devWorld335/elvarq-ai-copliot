import { useSyncExternalStore } from "react";

export type Model = {
  id: string;
  name: string;
  provider: string;
  inputPer1M: number;
  outputPer1M: number;
  context: string;
  tag: string;
  /** Needs a tier with premium models (Pro). */
  premium?: boolean;
};

/** `models` stays empty until /api/models answers. */
type Catalog = { models: Model[]; enabled: boolean; loaded: boolean };

let catalog: Catalog = { models: [], enabled: true, loaded: false };
const listeners = new Set<() => void>();
let requested = false;

function load() {
  if (requested || typeof window === "undefined") return;
  requested = true;
  fetch("/api/models")
    .then((res) => (res.ok ? (res.json() as Promise<{ models?: Model[]; enabled?: boolean }>) : Promise.reject(new Error(String(res.status)))))
    .then((data) => {
      catalog = { models: Array.isArray(data.models) ? data.models : [], enabled: data.enabled !== false, loaded: true };
      listeners.forEach((l) => l());
    })
    .catch(() => {
      requested = false;
      window.setTimeout(load, 5_000);
    });
}

export function useCatalog(): Catalog {
  load();
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => catalog,
  );
}

export const useModels = () => useCatalog().models;

export function findModel(id: string): Model | undefined {
  return catalog.models.find((m) => m.id === id);
}

/** Rough cost of one answer, from the model's per-1M-token prices. The receipt carries the real figure. */
export function estimateCost(model: Model, prompt: string): number {
  const promptTokens = 320 + prompt.length / 4;
  return (promptTokens * model.inputPer1M + 250 * model.outputPer1M) / 1e6;
}

import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { ArrowUp, Check, ChevronDown, Lock, ShieldCheck, Square } from "lucide-react";
import { Kbd } from "../ui";
import { estimateCost, useModels, type Model } from "../../lib/models";
import { useCa } from "../../lib/live";
import type { Billing, Tier } from "../../lib/assistant";
import { elq } from "../../lib/tiers";

const estimateUsd = (v: number) => `$${v < 0.01 ? v.toPrecision(2) : v.toFixed(3)}`;

const commands = (ca: string | null) => [
  { command: "/funding", example: "/funding ETH", hint: "48h funding history" },
  { command: "/whales", example: "/whales BTC", hint: "Largest open positions" },
  { command: "/check", example: ca ? `/check ${ca}` : "/check ", hint: "Elysium token risk report" },
  { command: "/market", example: "/market HYPE", hint: "Price, OI and volume" },
];

export function Composer({
  onSend,
  onStop,
  busy,
  blocked = false,
  model,
  onModelChange,
  inputRef,
  billing = null,
  payFactor = null,
  premiumLocked = false,
  premiumTier = null,
  symbol = "ELQ",
  onTiers,
}: {
  onSend: (text: string) => void;
  onStop: () => void;
  busy: boolean;
  /** True when the server says there are no free answers and no balance to charge. */
  blocked?: boolean;
  model: Model | null;
  onModelChange: (id: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  billing?: Billing | null;
  /** Paid answers cost the provider's price times this (markup and tier discount). null while free answers are being used. */
  payFactor?: number | null;
  /** The signed-in tier doesn't include premium models. */
  premiumLocked?: boolean;
  /** The lowest tier that includes premium models, for the lock hint. */
  premiumTier?: Tier | null;
  symbol?: string;
  onTiers?: () => void;
}) {
  const models = useModels();
  const ca = useCa();
  const [value, setValue] = useState("");
  const [modelOpen, setModelOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const suggestions = value.startsWith("/") && !value.includes(" ") ? commands(ca).filter((c) => c.command.startsWith(value.toLowerCase())) : [];

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value, inputRef]);

  useEffect(() => {
    if (!modelOpen) return;
    const close = (e: MouseEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setModelOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [modelOpen]);

  function submit() {
    if (!value.trim() || busy || blocked) return;
    onSend(value);
    setValue("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab" && suggestions.length) {
      e.preventDefault();
      setValue(suggestions[0].example);
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="relative">
      {suggestions.length > 0 && (
        <div className="scale-in absolute inset-x-0 bottom-full mb-2 overflow-hidden [--origin:bottom] rounded-[10px] border border-line-2 bg-panel-2 shadow-2xl shadow-black/50">
          {suggestions.map((s, i) => (
            <button
              key={s.command}
              type="button"
              onClick={() => {
                setValue(s.example);
                inputRef.current?.focus();
              }}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-panel-3 ${i === 0 ? "bg-panel-3/60" : ""}`}
            >
              <span className="font-mono text-accent-2">{s.command}</span>
              <span className="text-muted">{s.hint}</span>
              {i === 0 && (
                <span className="ml-auto">
                  <Kbd>Tab</Kbd>
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-line-2 bg-panel transition-colors focus-within:border-accent/60">
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about funding, positions, or paste an Elysium token address…"
          aria-label="Message"
          className="block max-h-[200px] w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[14.5px] leading-relaxed placeholder:text-faint focus:outline-none"
        />
        <div className="flex items-center gap-2 px-2.5 pt-1 pb-2.5">
          <div ref={pickerRef} className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={modelOpen}
              onClick={() => setModelOpen((v) => !v)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-muted transition-colors hover:bg-panel-2 hover:text-fg"
            >
              {model?.name ?? "Loading models…"}
              <ChevronDown className="size-3" />
            </button>
            {modelOpen && (
              <div role="listbox" className="scale-in absolute bottom-full left-0 [--origin:bottom_left] z-20 mb-2 w-80 overflow-hidden rounded-[10px] border border-line-2 bg-panel-2 p-1 shadow-2xl shadow-black/50">
                {models.map((m) => {
                  const locked = !!m.premium && premiumLocked;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={m.id === model?.id}
                      aria-disabled={locked}
                      onClick={() => {
                        setModelOpen(false);
                        if (locked) return onTiers?.();
                        onModelChange(m.id);
                      }}
                      className="flex w-full items-start gap-3 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-panel-3"
                    >
                      <div className={`min-w-0 flex-1 ${locked ? "opacity-60" : ""}`}>
                        <div className="flex items-center gap-2 text-sm">
                          {m.name}
                          <span className="rounded border border-line-2 px-1.5 text-[10px] text-muted">{m.tag}</span>
                        </div>
                        <div className="num mt-0.5 font-mono text-[11px] text-faint">
                          ${+m.inputPer1M.toPrecision(3)} in · ${+m.outputPer1M.toPrecision(3)} out per 1M · {m.context}
                        </div>
                        {locked && (
                          <div className="mt-1 text-[11px] text-accent-2">
                            {premiumTier ? `Unlocks with ${premiumTier.name}: hold ${elq(premiumTier.minElq, symbol)}` : "Needs a higher tier"}
                          </div>
                        )}
                      </div>
                      {locked ? <Lock className="mt-0.5 size-3.5 text-faint" /> : m.id === model?.id && <Check className="mt-0.5 size-4 text-accent" />}
                    </button>
                  );
                })}
                <div className="mt-1 flex items-center gap-1.5 border-t border-line px-2.5 pt-2 pb-1.5 text-[11px] text-faint">
                  <ShieldCheck className="size-3.5 text-up" />
                  Zero-retention providers only
                </div>
              </div>
            )}
          </div>
          <span className="hidden items-center gap-1 text-[11px] text-faint sm:flex">
            <ShieldCheck className="size-3.5 text-up" />
            Identity stripped
          </span>
          <span
            className="num ml-auto font-mono text-[11px] text-faint"
            title={
              billing === "free"
                ? "Free answers are used first. Nothing is charged to your balance."
                : payFactor !== null
                  ? "Estimate of what will be charged: provider price plus markup, minus your tier discount. The receipt shows the real figure."
                  : "Estimate from the model's per-token prices. The receipt shows the real cost."
            }
          >
            {billing === "free" ? "Free answer" : model ? `≈ ${estimateUsd(estimateCost(model, value) * (payFactor ?? 1))}` : ""}
          </span>
          {busy ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop answering"
              title="Stop"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-line-2 bg-panel-2 text-fg transition-[background-color,transform] hover:bg-panel-3 active:scale-95"
            >
              <Square className="size-3 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!value.trim() || blocked}
              aria-label="Send"
              title={blocked ? "No free answers left today." : undefined}
              className="inline-flex size-8 items-center justify-center rounded-lg bg-accent text-accent-fg transition-[background-color,opacity,transform] hover:bg-accent-2 active:scale-95 disabled:opacity-30"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

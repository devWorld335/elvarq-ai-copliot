import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ChartColumn,
  Command,
  Cpu,
  EyeOff,
  Fingerprint,
  Globe,
  House,
  Lock,
  MessageSquare,
  PanelLeft,
  PanelRight,
  Plus,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Atmosphere } from "../components/Atmosphere";
import { Composer } from "../components/chat/Composer";
import { AssistantBlock, UserBubble } from "../components/chat/Message";
import { FundingBars, LineChart } from "../components/charts";
import { CommandPalette, type PaletteItem } from "../components/CommandPalette";
import { Ghost } from "../components/Ghost";
import { Logo } from "../components/Logo";
import { Badge, Button, Delta, IconButton, Kbd, Stat } from "../components/ui";
import { BRAND } from "../lib/brand";
import {
  historyFor,
  isBusy,
  loadConversations,
  saveConversations,
  titleFrom,
  type AssistantMessage,
  type Conversation,
  type UserMessage,
} from "../lib/chat";
import { pct, price, shortAddr, usd } from "../lib/format";
import { clearAccountError, refreshAccount, signIn, useAccount } from "../lib/account";
import { getFunding, getMarket, getPrices, useCa, useLive } from "../lib/live";
import { TopUpDialog } from "../components/TopUpDialog";
import { TiersDialog } from "../components/TiersDialog";
import { AccountMenu } from "../components/AccountMenu";
import { TierBadge, TierProgress } from "../components/Tier";
import { COINS, type Coin } from "../lib/mock";
import { useCatalog } from "../lib/models";
import { ChatError, refreshAllowance, streamChat, uid, useAllowance, type Allowance, type ChatEvent, type Receipt } from "../lib/assistant";
import { payMultiplier } from "../lib/tiers";

const suggestions = (ca: string | null): { icon: ReactNode; title: string; prompt: string }[] => [
  { icon: <ChartColumn />, title: "ETH funding and positioning", prompt: "What's ETH funding doing, and who's positioned?" },
  { icon: <Users />, title: "Who's big on BTC", prompt: "Who has the largest BTC positions right now?" },
  ...(ca ? [{ icon: <ScanSearch />, title: "Is this token safe?", prompt: `/check ${ca}` }] : []),
  { icon: <Activity />, title: "HYPE snapshot", prompt: "Give me a HYPE market snapshot" },
];

export default function Workspace() {
  const navigate = useNavigate();
  const catalog = useCatalog();
  const models = catalog.models;
  const ca = useCa();
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pickedModelId, setModelId] = useState<string | null>(null);
  const allowance = useAllowance();
  const [lastReceipt, setLastReceipt] = useState<Receipt | null>(null);
  const [watch, setWatch] = useState<Coin>("ETH");
  const acct = useAccount();
  const signedIn = acct.status === "signed_in";
  const balance = signedIn ? (acct.account?.balanceUsd ?? allowance?.balanceUsd ?? null) : null;
  // The server decides; "none" means no free answers and no deposit to charge. Older servers only send the counts.
  const outOfFree = allowance ? (allowance.billing ? allowance.billing === "none" : allowance.remaining === 0 && !(balance && balance > 0)) : false;
  const premiumLocked = allowance ? !allowance.tier?.premiumModels : false;
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [tiersOpen, setTiersOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const streams = useRef(new Map<string, AbortController>());
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const busy = isBusy(active);
  const picked = models.find((m) => m.id === pickedModelId) ?? models[0] ?? null;
  const model = picked?.premium && premiumLocked ? (models.find((m) => !m.premium) ?? picked) : picked;
  const payFactor = allowance && allowance.billing === "paid" ? payMultiplier(allowance.markupPct, allowance.discountPct) : null;

  useEffect(() => {
    const open = streams.current;
    return () => open.forEach((controller) => controller.abort());
  }, []);

  useEffect(() => {
    void refreshAccount();
  }, []);

  useEffect(() => {
    if (conversations.some(isBusy)) return;
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [conversations, activeId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "/" && document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setLeftOpen(false);
        setRightOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const patch = (convId: string, msgId: string, fn: (m: AssistantMessage) => AssistantMessage) => {
    setConversations((list) =>
      list.map((c) =>
        c.id !== convId
          ? c
          : { ...c, updatedAt: Date.now(), messages: c.messages.map((m) => (m.id === msgId && m.role === "assistant" ? fn(m) : m)) },
      ),
    );
  };

  const send = (raw: string) => {
    const prompt = raw.trim();
    if (!prompt || busy || outOfFree) return;
    const history = historyFor(active, prompt);
    const now = Date.now();
    const user: UserMessage = { id: uid(), role: "user", text: prompt, createdAt: now };
    const reply: AssistantMessage = {
      id: uid(),
      role: "assistant",
      modelId: model?.id ?? "",
      text: "",
      phase: "waiting",
      receipt: null,
      error: null,
      createdAt: now,
    };

    let convId = active?.id ?? null;
    if (convId) {
      const id = convId;
      setConversations((list) => list.map((c) => (c.id === id ? { ...c, updatedAt: now, messages: [...c.messages, user, reply] } : c)));
    } else {
      convId = uid();
      const conversation: Conversation = { id: convId, title: titleFrom(prompt), createdAt: now, updatedAt: now, messages: [user, reply] };
      setConversations((list) => [conversation, ...list]);
      setActiveId(convId);
    }
    stickToBottom.current = true;

    const id = convId;
    const update = (fn: (m: AssistantMessage) => AssistantMessage) => patch(id, reply.id, fn);
    const mentioned = COINS.find((c) => new RegExp(`\\b${c}\\b`, "i").test(prompt));
    if (mentioned) setWatch(mentioned);

    let finished = false;
    const onEvent = (event: ChatEvent) => {
      switch (event.type) {
        case "delta":
          if (typeof event.text === "string") update((m) => ({ ...m, phase: "streaming", text: m.text + event.text }));
          break;
        case "message":
          if (typeof event.text === "string") update((m) => ({ ...m, text: event.text }));
          break;
        case "receipt":
          if (event.receipt && typeof event.receipt === "object") {
            update((m) => ({ ...m, receipt: event.receipt }));
            setLastReceipt(event.receipt);
          }
          break;
        case "finish":
          finished = true;
          update((m) => ({ ...m, phase: "done", text: m.text || (typeof event.text === "string" ? event.text : "") }));
          break;
        case "error":
          finished = true;
          update((m) => ({ ...m, phase: "done", error: event.errorText || "The answer stopped early." }));
          break;
      }
    };

    const controller = new AbortController();
    streams.current.set(reply.id, controller);
    streamChat(model?.id, history, onEvent, controller.signal)
      .then(() => {
        if (!finished) update((m) => (m.error ? m : { ...m, error: m.text ? "The answer may be incomplete: the stream ended early." : "The server closed the connection without answering." }));
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return update((m) => ({ ...m, error: m.text ? null : "Stopped." }));
        update((m) =>
          error instanceof ChatError && (error.status === 402 || error.status === 429)
            ? { ...m, error: error.message, errorStatus: error.status, errorBalanceUsd: error.balanceUsd, errorMaxCostUsd: error.maxCostUsd }
            : { ...m, error: error instanceof Error && error.message ? error.message : "Something went wrong. Try again." },
        );
      })
      .finally(() => {
        streams.current.delete(reply.id);
        update((m) => ({ ...m, phase: "done" }));
        // Balance and free count both change after an answer.
        void (signedIn ? refreshAccount() : refreshAllowance());
      });
  };

  const stop = () => streams.current.forEach((controller) => controller.abort());

  const newChat = useCallback(() => {
    setActiveId(null);
    setLeftOpen(false);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const removeChat = (id: string) => {
    setConversations((list) => list.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
  };

  const paletteItems = useMemo<PaletteItem[]>(() => {
    const ask = (prompt: string) => () => window.setTimeout(() => sendRef.current(prompt), 0);
    return [
      { id: "new", group: "Chat", label: "New chat", icon: <Plus />, run: newChat },
      ...COINS.map((c) => ({ id: `funding-${c}`, group: "Ask", label: `Funding history: ${c}`, hint: `/funding ${c}`, icon: <ChartColumn />, run: ask(`/funding ${c}`) })),
      ...COINS.map((c) => ({ id: `whales-${c}`, group: "Ask", label: `Largest positions: ${c}`, hint: `/whales ${c}`, icon: <Users />, run: ask(`/whales ${c}`) })),
      ...(ca ? [{ id: "check", group: "Ask", label: "Check the token", hint: shortAddr(ca), icon: <ScanSearch />, run: ask(`/check ${ca}`) }] : []),
      ...models.map((m) => ({
        id: `model-${m.id}`,
        group: "Model",
        label: `Use ${m.name}`,
        hint: `$${+m.inputPer1M.toPrecision(3)} / $${+m.outputPer1M.toPrecision(3)} per 1M`,
        icon: <Cpu />,
        run: () => setModelId(m.id),
      })),
      { id: "home", group: "Go to", label: "Home", icon: <House />, run: () => navigate("/") },
    ];
  }, [navigate, newChat, models, ca]);

  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-11 shrink-0 items-center gap-3 border-b border-line bg-panel px-3">
        <IconButton label="Conversations" className="lg:hidden" onClick={() => setLeftOpen(true)}>
          <PanelLeft className="size-4" />
        </IconButton>
        <div className="hidden lg:block lg:w-[220px]">
          <Logo />
        </div>
        <Ticker onPick={setWatch} watch={watch} />

        <div className="ml-auto flex items-center gap-2">
          {acct.error && (
            <button type="button" onClick={clearAccountError} title="Dismiss" className="hidden max-w-xs truncate text-xs text-down lg:block">
              {acct.error}
            </button>
          )}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette"
            title="Search or run a command"
            className="hidden h-7 shrink-0 items-center gap-1.5 rounded-md border border-line-2 px-2 text-xs text-muted transition-colors hover:border-faint hover:text-fg xl:flex"
          >
            <Command className="size-3.5" />
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </button>
          <Badge dot tone="neutral" className="hidden h-7 2xl:inline-flex" title={`${BRAND.chain}, chain ID ${BRAND.chainId}`}>
            {BRAND.chain} Â· {BRAND.chainId}
          </Badge>
          <DataBadge />
          <div className="hidden h-7 items-center gap-2 rounded-md border border-line-2 pr-0.5 pl-1 sm:flex">
            <button
              type="button"
              onClick={() => setTiersOpen(true)}
              title={`$${allowance?.holding.symbol ?? BRAND.ticker} holder tiers`}
              className="rounded-full transition-opacity hover:opacity-80"
            >
              {allowance?.tier ? <TierBadge tier={allowance.tier} icon /> : <span className="px-1.5 text-[11px] text-faint">Tiers</span>}
            </button>
            <span className="h-3.5 w-px bg-line-2" aria-hidden="true" />
            <span
              className="text-[11px] whitespace-nowrap text-faint"
              title={allowance ? `${allowance.limit} free answers a day, ${allowance.used} used. After that, answers are charged to your balance.` : undefined}
            >
              {allowance?.billing === "paid" ? "Balance" : "Free today"}
            </span>
            <span key={`${balance}-${allowance?.used}`} className={`num -mx-1 rounded px-1 font-mono text-sm ${allowance && allowance.used > 0 ? "flash-down" : ""}`}>
              {allowance?.billing === "paid" && balance !== null ? usd(balance) : allowance ? `${allowance.used}/${allowance.limit}` : "â"}
            </span>
            <Button size="sm" variant={outOfFree ? "light" : "ghost"} className={outOfFree ? "h-6" : "h-6 text-accent-2"} onClick={() => setTopUpOpen(true)}>
              Top up
            </Button>
          </div>
          {signedIn && acct.account ? (
            <AccountMenu address={acct.account.address} balance={balance} onTopUp={() => setTopUpOpen(true)} />
          ) : (
            <Button
              size="md"
              variant="primary"
              className="h-7 !rounded-full text-[13px] shadow-[0_0_18px_-4px_rgba(125,251,216,0.7)]"
              onClick={() => void signIn()}
              disabled={acct.status === "signing_in" || acct.status === "checking"}
              title={acct.status === "unavailable" ? "Account server unreachable" : undefined}
            >
              <Wallet className="size-3.5" />
              {acct.status === "signing_in" ? "Check walletâ¦" : "Connect"}
            </Button>
          )}
          <IconButton label="Market context" className="xl:hidden" onClick={() => setRightOpen(true)}>
            <PanelRight className="size-4" />
          </IconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <Drawer side="left" open={leftOpen} onClose={() => setLeftOpen(false)} className="lg:static lg:flex lg:w-[236px] lg:translate-x-0 lg:bg-panel">
          <Sidebar
            conversations={conversations}
            activeId={activeId}
            onClose={() => setLeftOpen(false)}
            onNew={newChat}
            onSelect={(id) => {
              setActiveId(id);
              setLeftOpen(false);
              stickToBottom.current = true;
            }}
            onDelete={removeChat}
          />
        </Drawer>

        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="opacity-70">
            <Atmosphere />
          </div>
          <div
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}
            className="relative z-10 min-h-0 flex-1 overflow-y-auto"
          >
            {active ? (
              <div className="mx-auto max-w-[44rem] space-y-6 px-4 pt-8 pb-10 sm:px-6">
                {active.messages.map((m, i) =>
                  m.role === "user" ? (
                    <UserBubble key={m.id} message={m} />
                  ) : (
                    <AssistantBlock
                      key={m.id}
                      message={m}
                      onFollowUp={i === active.messages.length - 1 && !busy ? send : undefined}
                      signedIn={signedIn}
                      onTopUp={() => setTopUpOpen(true)}
                      onSignIn={() => void signIn()}
                    />
                  ),
                )}
              </div>
            ) : (
              <EmptyState onPick={send} />
            )}
          </div>
          <div className="relative z-10 mx-auto w-full max-w-[44rem] px-4 pb-4 sm:px-6">
            <Composer
              onSend={send}
              onStop={stop}
              busy={busy}
              blocked={outOfFree}
              model={model}
              onModelChange={setModelId}
              inputRef={inputRef}
              billing={allowance?.billing ?? null}
              payFactor={payFactor}
              premiumLocked={premiumLocked}
              premiumTier={allowance?.tiers.find((t) => t.premiumModels) ?? null}
              symbol={allowance?.holding.symbol ?? BRAND.ticker}
              onTiers={() => setTiersOpen(true)}
            />
            {outOfFree ? (
              <div className="fade-in mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12.5px] text-warn">
                <span>{signedIn ? "Free answers are used up and your balance is empty." : "Free answers are used up for today. Sign in and deposit HYPE to keep asking."}</span>
                <Button size="sm" variant="light" onClick={() => (signedIn ? setTopUpOpen(true) : void signIn())}>
                  {signedIn ? "Top up" : <><Wallet className="size-3.5" />Sign in</>}
                </Button>
              </div>
            ) : (
              !catalog.enabled && <p className="mt-2 text-center text-[12px] text-warn">Answers are switched off on this server right now. Market data and token checks still work.</p>
            )}
            <p className="mt-2 text-center text-[11px] text-faint">
              Your wallet, IP and device are removed before anything reaches the model. Chats stay in this browser.
            </p>
          </div>
        </main>

        <Drawer side="right" open={rightOpen} onClose={() => setRightOpen(false)} className="xl:static xl:flex xl:w-[340px] xl:translate-x-0 xl:bg-panel">
          <ContextPanel
            watch={watch}
            onWatch={setWatch}
            balance={balance}
            freeLeft={allowance?.remaining ?? null}
            allowance={allowance}
            signedIn={signedIn}
            onTiers={() => setTiersOpen(true)}
            lastReceipt={lastReceipt}
            onClose={() => setRightOpen(false)}
          />
        </Drawer>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />
      {topUpOpen && <TopUpDialog onClose={() => setTopUpOpen(false)} />}
      {tiersOpen && <TiersDialog onClose={() => setTiersOpen(false)} onTopUp={() => setTopUpOpen(true)} />}
    </div>
  );
}

function Drawer({
  side,
  open,
  onClose,
  className,
  children,
}: {
  side: "left" | "right";
  open: boolean;
  onClose: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <>
      {open && <div className={`backdrop-in fixed inset-0 z-30 bg-black/60 ${side === "left" ? "lg:hidden" : "xl:hidden"}`} onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 z-40 flex w-[300px] max-w-[85vw] flex-col bg-bg transition-transform duration-200 ${
          side === "left" ? `left-0 border-r border-line ${open ? "translate-x-0" : "-translate-x-full"}` : `right-0 border-l border-line ${open ? "translate-x-0" : "translate-x-full"}`
        } ${className}`}
      >
        {children}
      </aside>
    </>
  );
}

function Sidebar({
  conversations,
  activeId,
  onClose,
  onNew,
  onSelect,
  onDelete,
}: {
  conversations: Conversation[];
  activeId: string | null;
  onClose: () => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const startOfDay = new Date().setHours(0, 0, 0, 0);
  const groups = [
    { label: "Today", items: conversations.filter((c) => c.updatedAt >= startOfDay) },
    { label: "Earlier", items: conversations.filter((c) => c.updatedAt < startOfDay) },
  ].filter((g) => g.items.length);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between py-2 pr-2 pl-3 lg:hidden">
        <Logo />
        <IconButton label="Close" onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>
      <div className="p-3 pb-2">
        <Button variant="secondary" className="w-full justify-start" onClick={onNew}>
          <Plus className="size-4" />
          New chat
        </Button>
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label="Conversations">
        {groups.length === 0 && (
          <p className="px-3 py-6 text-[13px] leading-relaxed text-faint">No conversations yet. They'll appear here and stay on this device.</p>
        )}
        {groups.map((g) => (
          <div key={g.label} className="mt-2">
            <div className="label px-2.5 pt-1 pb-1.5">{g.label}</div>
            {g.items.map((c) => (
              <div key={c.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 pr-8 text-left text-[13px] transition-colors ${
                    c.id === activeId ? "bg-panel-2 text-fg" : "text-muted hover:bg-panel hover:text-fg"
                  }`}
                >
                  <MessageSquare className="size-3.5 shrink-0 text-faint" />
                  <span className="truncate">{c.title}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete "${c.title}"`}
                  onClick={() => onDelete(c.id)}
                  className="absolute top-1/2 right-1.5 hidden size-6 -translate-y-1/2 items-center justify-center rounded text-faint hover:bg-panel-3 hover:text-down group-hover:flex focus-visible:flex"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex gap-2.5 rounded-lg border border-line bg-panel p-3">
          <Lock className="mt-0.5 size-4 shrink-0 text-up" />
          <p className="text-xs leading-relaxed text-muted">Chats are stored in this browser only. Our servers keep the bill, never the conversation.</p>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  const ca = useCa();
  return (
    <div className="mx-auto flex min-h-full max-w-[44rem] flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rise">
        <Ghost size={72} />
      </div>
      <h1 className="mega ghost-text rise mt-5 text-[56px] [--delay:80ms]">
        ask the market<span className="dot" />
      </h1>
      <p className="rise mt-2 max-w-md text-sm leading-relaxed text-muted [--delay:140ms]">
        Live funding, positions and token risk from Hyperliquid and {BRAND.chain}. Nobody upstream learns who asked.
      </p>

      <MarketPulse onPick={onPick} />

      <div className="label rise mt-8 mb-2 [--delay:300ms]">Try asking</div>
      <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
        {suggestions(ca).map((s, i) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onPick(s.prompt)}
            style={{ "--delay": `${340 + i * 50}ms` } as CSSProperties}
            className="rise group flex items-center gap-3 bg-panel px-3.5 py-3 text-left transition-colors hover:bg-panel-2"
          >
            <span className="text-faint transition-colors group-hover:text-accent [&>svg]:size-4">{s.icon}</span>
            <span className="min-w-0">
              <span className="block text-[13px] font-medium">{s.title}</span>
              <span className="mt-px block truncate text-xs text-faint">{s.prompt}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="rise mt-5 flex items-center gap-1.5 text-xs text-faint [--delay:560ms]">
        <Kbd>/</Kbd> to type Â· <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd> for commands
      </p>
    </div>
  );
}

function Ticker({ watch, onPick }: { watch: Coin; onPick: (coin: Coin) => void }) {
  const { markets } = useLive();
  return (
    <div className="hidden min-w-0 items-center gap-1 overflow-hidden md:flex">
      {COINS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          aria-pressed={c === watch}
          className={`flex shrink-0 items-baseline gap-1.5 rounded-md px-2 py-1 font-mono text-xs transition-colors hover:bg-panel-2 ${c === watch ? "bg-panel-2" : ""}`}
        >
          <span className="text-muted">{c}</span>
          <span className="num text-fg">{markets[c] ? price(markets[c].price) : "—"}</span>
          {markets[c] && <Delta value={markets[c].change24h} className="text-[11px]" />}
        </button>
      ))}
    </div>
  );
}

function MarketPulse({ onPick }: { onPick: (prompt: string) => void }) {
  const { markets } = useLive();
  return (
    <div className="rise mt-7 overflow-hidden rounded-lg border border-line bg-panel [--delay:220ms]">
      <table className="w-full text-left text-[12px]">
        <thead>
          <tr className="label border-b border-line">
            <th className="px-3.5 py-2 font-medium">Market</th>
            <th className="py-2 text-right font-medium">Price</th>
            <th className="py-2 text-right font-medium">24h</th>
            <th className="hidden py-2 text-right font-medium sm:table-cell">Funding / h</th>
            <th className="px-3.5 py-2 text-right font-medium">Open interest</th>
          </tr>
        </thead>
        <tbody className="num font-mono">
          {COINS.map((c) => {
            const m = markets[c];
            return (
              <tr key={c} onClick={() => onPick(`/market ${c}`)} className="cursor-pointer border-t border-line transition-colors first:border-0 hover:bg-panel-2">
                <td className="px-3.5 py-2 font-sans text-[13px] font-medium">{c}-PERP</td>
                <td className="py-2 text-right">{m ? `$${price(m.price)}` : "—"}</td>
                <td className="py-2 text-right">{m ? <Delta value={m.change24h} /> : "—"}</td>
                <td className="hidden py-2 text-right sm:table-cell">{m ? <Delta value={m.fundingHourly} digits={4} /> : "—"}</td>
                <td className="px-3.5 py-2 text-right text-muted">{m ? usd(m.openInterest) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DataBadge() {
  const { status } = useLive();
  if (status === "live")
    return (
      <Badge dot tone="up" className="hidden md:inline-flex" title="Prices and funding from Hyperliquid, refreshed every few seconds">
        Live data
      </Badge>
    );
  return (
    <Badge tone="warn" className="hidden md:inline-flex" title={status === "offline" ? "The data server can't be reached" : undefined}>
      {status === "offline" ? "Offline" : "Connecting"}
    </Badge>
  );
}

function LivePrice({ coin }: { coin: Coin }) {
  const { markets } = useLive();
  const target = markets[coin]?.price;
  const [state, setState] = useState<{ value: number; dir: number; tick: number } | null>(null);

  useEffect(() => {
    if (target === undefined) return;
    setState((s) => (!s || s.value === target ? { value: target, dir: 0, tick: s?.tick ?? 0 } : { value: target, dir: Math.sign(target - s.value), tick: s.tick + 1 }));
  }, [target]);

  if (target === undefined) return <span className="font-mono text-[26px] tracking-tight text-faint">—</span>;
  const shown = state?.value ?? target;
  return (
    <span key={state?.tick ?? 0} className={`num -mx-1 rounded px-1 font-mono text-[26px] tracking-tight ${state && state.dir > 0 ? "flash-up" : state && state.dir < 0 ? "flash-down" : ""}`}>
      ${price(shown)}
    </span>
  );
}

function ContextPanel({
  watch,
  onWatch,
  balance,
  freeLeft,
  allowance,
  signedIn,
  onTiers,
  lastReceipt,
  onClose,
}: {
  watch: Coin;
  onWatch: (coin: Coin) => void;
  balance: number | null;
  freeLeft: number | null;
  allowance: Allowance | null;
  signedIn: boolean;
  onTiers: () => void;
  lastReceipt: Receipt | null;
  onClose: () => void;
}) {
  useLive();
  const m = getMarket(watch);
  const series = getPrices(watch);
  const funding = getFunding(watch, 24);
  const lastFunding = funding.length ? funding[funding.length - 1] : null;
  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <div className="flex items-center justify-between border-b border-line py-1.5 pr-2 pl-4 xl:hidden">
        <span className="text-sm font-medium">Market context</span>
        <IconButton label="Close" onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>

      <div className="flex border-b border-line" role="tablist" aria-label="Watched market">
        {COINS.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === watch}
            onClick={() => onWatch(c)}
            className={`-mb-px border-b-2 px-4 py-2.5 font-mono text-xs transition-colors ${c === watch ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <section className="border-b border-line p-4">
        <div className="flex items-baseline justify-between">
          <span className="label">{watch}-PERP</span>
          {m && <Delta value={m.change24h} className="text-xs" />}
        </div>
        <LivePrice key={watch} coin={watch} />
        {!m && <p className="mt-2 text-[12px] text-faint">No live data for this market.</p>}
        <LineChart
          key={`price-${watch}`}
          className="mt-2"
          height={84}
          data={series}
          tone={m && m.change24h >= 0 ? "up" : "down"}
          interactive
          format={(v) => `$${price(v)}`}
          label={(i) => `${Math.round(((series.length - 1 - i) * 15) / 60)}h ago`}
          ariaLabel={`${watch} price, last 24 hours`}
        />
        <div key={`stats-${watch}`} className="fade-in mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          <Stat label="Funding / h" value={m ? <Delta value={m.fundingHourly} digits={4} /> : "—"} />
          <Stat label="Annualized" value={m ? <Delta value={m.fundingHourly * 24 * 365} digits={1} /> : "—"} />
          <Stat label="Open interest" value={m ? usd(m.openInterest) : "—"} />
          <Stat label="24h volume" value={m ? usd(m.volume24h) : "—"} />
        </div>
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-[11px] text-faint">
            <span>Funding, 24h</span>
            <span className="num font-mono">{lastFunding === null ? "—" : pct(lastFunding, 4)}</span>
          </div>
          <FundingBars key={`funding-${watch}`} data={funding} height={44} />
        </div>
      </section>

      <section className="border-b border-line p-4">
        <div className="flex items-center justify-between">
          <h2 className="label">Session</h2>
          <TierBadge tier={allowance?.tier} icon />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
          <Stat label="Balance" value={balance === null ? "Not signed in" : usd(balance)} />
          <Stat label="Free answers left" value={freeLeft === null ? "â" : `${freeLeft} today`} />
          {allowance && allowance.billing !== "free" && (
            <Stat label="Paid answers" value={`${allowance.markupPct}% markup`} sub={allowance.discountPct > 0 ? `${allowance.discountPct}% tier discount` : "No tier discount"} />
          )}
        </div>
        {allowance && (
          <div className="mt-4 rounded-lg border border-line bg-panel p-3">
            <TierProgress allowance={allowance} signedIn={signedIn} />
            <button type="button" onClick={onTiers} className="mt-3 text-xs text-accent-2 transition-colors hover:text-fg">
              See all tiers â
            </button>
          </div>
        )}
      </section>

      <section className="p-4">
        <h2 className="label">Last request, upstream</h2>
        <ul className="mt-3 space-y-2 text-[13px]">
          <PrivacyRow icon={<Wallet />} label="Wallet address" status="removed" />
          <PrivacyRow icon={<Globe />} label="IP address" status="removed" />
          <PrivacyRow icon={<Smartphone />} label="Device and browser" status="removed" />
          <PrivacyRow icon={<Fingerprint />} label="User ID" status="removed" />
          <PrivacyRow icon={<EyeOff />} label="Your question" status="sent" />
        </ul>
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-panel p-3 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-up" />
          {lastReceipt
            ? `Sent with a shared key to a zero-retention provider for ${lastReceipt.modelName}.`
            : "The model needs your question to answer it. Everything that identifies you is removed first."}
        </div>
      </section>
    </div>
  );
}

function PrivacyRow({ icon, label, status }: { icon: ReactNode; label: string; status: "removed" | "sent" }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="text-faint [&>svg]:size-3.5">{icon}</span>
      <span className={status === "removed" ? "text-muted line-through decoration-faint" : "text-fg"}>{label}</span>
      <span className={`ml-auto font-mono text-[11px] ${status === "removed" ? "text-up" : "text-muted"}`}>{status === "removed" ? "removed" : "sent"}</span>
    </li>
  );
}
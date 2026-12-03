import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, MONO, SANS, SITE } from "../theme";
import { Caption, Check, Chip, EndCard, Eyebrow, Ghost, Lead, Mark, Panel, Rise, Shot, TitleCard, Video, Warn, typed, useCount, type Scene } from "../kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function Heading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div style={{ width: 640 }}>
      <Eyebrow delay={2}>{eyebrow}</Eyebrow>
      <div style={{ height: 24 }} />
      <Rise delay={8}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 62, letterSpacing: "-0.035em", lineHeight: 1.06, color: C.fg }}>{title}</div>
      </Rise>
      {body && (
        <>
          <div style={{ height: 22 }} />
          <Lead delay={18} size={30}>
            {body}
          </Lead>
        </>
      )}
    </div>
  );
}

function ChainStats() {
  const f = useCurrentFrame();
  const block = 4812330 + Math.floor(Math.max(0, f - 30) / 12);
  const rtt = Math.round(36 + 5 * Math.sin(f / 11));
  const tiles = [
    ["Chain ID", "99901", "Elysium network"],
    ["Gas token", "HYPE", "Fees paid in HYPE"],
    ["Latest block", `#${block.toLocaleString("en-US")}`, "Read over RPC"],
    ["RPC round trip", `${rtt} ms`, "Measured live"],
  ];
  return (
    <AbsoluteFill style={{ padding: "160px 150px 0" }}>
      <Eyebrow delay={2}>Connected to Elysium</Eyebrow>
      <div style={{ height: 22 }} />
      <Rise delay={8}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 66, letterSpacing: "-0.035em", lineHeight: 1.06, color: C.fg, maxWidth: 1400 }}>
          Elvarq talks to the chain directly, not through a dashboard.
        </div>
      </Rise>
      <div style={{ height: 60 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 26 }}>
        {tiles.map(([k, v, s], i) => (
          <Rise key={k} delay={20 + i * 8} y={40}>
            <Panel glow={i < 2} style={{ padding: "34px 34px", height: 250 }}>
              <div style={{ fontFamily: MONO, fontSize: 19, color: C.faint, letterSpacing: "0.16em", textTransform: "uppercase" }}>{k}</div>
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 64, letterSpacing: "-0.04em", color: i < 2 ? C.accent : C.fg, marginTop: 24, textShadow: i < 2 ? "0 0 30px rgba(125,251,216,0.4)" : undefined }}>{v}</div>
              <div style={{ fontFamily: SANS, fontSize: 24, color: C.muted, marginTop: 12 }}>{s}</div>
            </Panel>
          </Rise>
        ))}
      </div>
      <Rise delay={60}>
        <div style={{ fontFamily: SANS, fontSize: 20, color: C.faint, marginTop: 28 }}>Block and latency values shown are illustrative.</div>
      </Rise>
    </AbsoluteFill>
  );
}

function SignIn() {
  const f = useCurrentFrame();
  const msg = [
    `${SITE ?? "Elvarq"} wants you to sign in with your Ethereum account:`,
    "0x7a3f…8d05",
    "",
    "Sign in to Elvarq. This does not send a transaction or cost gas.",
    "",
    ...(SITE ? [`URI: https://${SITE}`] : []),
    "Version: 1",
    "Chain ID: 99901",
    "Nonce: 8f2c41ad",
  ].join("\n");
  const signed = f > 150;
  const press = interpolate(f, [140, 146, 152], [1, 0.94, 1], clamp);
  return (
    <AbsoluteFill style={{ padding: "0 150px", flexDirection: "row", alignItems: "center", gap: 90 }}>
      <div>
        <Heading eyebrow="Sign-in with Ethereum" title="Your wallet is your account." body="Sign one message. No email, no password, no gas." />
        <div style={{ height: 34 }} />
        <Rise delay={30}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", width: 640 }}>
            <Chip>SIWE · EIP-4361</Chip>
            <Chip>one-time nonce</Chip>
            <Chip tone="plain">no transaction</Chip>
          </div>
        </Rise>
      </div>
      <Rise delay={12} y={50} style={{ flex: 1 }}>
        <Panel glow style={{ padding: "30px 38px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: MONO, fontSize: 20, color: C.faint, letterSpacing: "0.14em" }}>SIGNATURE REQUEST</span>
            <Chip style={{ fontSize: 18, padding: "6px 14px" }}>Elysium · 99901</Chip>
          </div>
          <pre style={{ fontFamily: MONO, fontSize: 25, lineHeight: 1.55, color: C.fg, whiteSpace: "pre-wrap", margin: "22px 0", minHeight: 400 }}>{typed(msg, 24, f, 2.4)}</pre>
          <div style={{ display: "flex", gap: 16 }}>
            <div style={{ flex: 1, textAlign: "center", padding: "18px 0", borderRadius: 14, border: `1px solid ${C.line}`, fontFamily: SANS, fontSize: 26, color: C.muted }}>Cancel</div>
            <div
              style={{
                flex: 1,
                textAlign: "center",
                padding: "18px 0",
                borderRadius: 14,
                background: signed ? C.accentSoft : C.accent,
                border: `1px solid ${C.accent}`,
                fontFamily: SANS,
                fontWeight: 700,
                fontSize: 26,
                color: signed ? C.accent : "#03110d",
                transform: `scale(${press})`,
              }}
            >
              {signed ? "✓ Signed in" : "Sign"}
            </div>
          </div>
        </Panel>
      </Rise>
    </AbsoluteFill>
  );
}

function TopUp() {
  const f = useCurrentFrame();
  const fly = interpolate(f, [60, 120], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const credited = useCount(2.5, 130, 30);
  const node = (title: string, sub: string, lit: boolean) => (
    <Panel glow={lit} style={{ width: 400, height: 230, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 10 }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 38, color: C.fg }}>{title}</div>
      <div style={{ fontFamily: MONO, fontSize: 21, color: lit ? C.accent : C.faint }}>{sub}</div>
    </Panel>
  );
  return (
    <AbsoluteFill style={{ padding: "160px 150px 0", alignItems: "center" }}>
      <Eyebrow delay={2}>Topping up</Eyebrow>
      <div style={{ height: 22 }} />
      <Rise delay={8}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 66, letterSpacing: "-0.035em", color: C.fg, textAlign: "center" }}>A plain HYPE transfer to the vault.</div>
      </Rise>
      <div style={{ height: 90 }} />
      <div style={{ position: "relative", width: 1400, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Rise delay={16}>{node("Your wallet", "0x7a3f…8d05", f < 60)}</Rise>
        <Rise delay={22}>{node("Elvarq vault", "contract on Elysium", f > 120)}</Rise>
        <div style={{ position: "absolute", left: 420, right: 420, top: "50%", height: 2, background: C.line }} />
        <div style={{ position: "absolute", left: 420, width: `${fly * 560}px`, top: "50%", height: 3, background: C.accent, boxShadow: `0 0 12px ${C.accent}` }} />
        {f > 56 && f < 128 && (
          <div style={{ position: "absolute", left: 420 + fly * 560 - 70, top: "50%", marginTop: -36 }}>
            <Chip style={{ fontSize: 26, padding: "14px 22px", background: "#0c1a17" }}>2.5 HYPE</Chip>
          </div>
        )}
        <div style={{ position: "absolute", left: 420, right: 420, top: "50%", marginTop: 36, textAlign: "center", fontFamily: MONO, fontSize: 20, color: C.faint, opacity: interpolate(f, [30, 45], [0, 1], clamp) }}>
          eth_sendTransaction → vault · 2.5 HYPE
        </div>
      </div>
      <div style={{ height: 70 }} />
      <Rise delay={128}>
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Check size={40} />
          <span style={{ fontFamily: SANS, fontSize: 36, color: C.fg }}>
            Credited to the wallet that sent it: <span style={{ fontFamily: MONO, color: C.accent }}>+{credited.toFixed(2)} HYPE</span>
          </span>
        </div>
      </Rise>
      <Rise delay={146}>
        <div style={{ display: "flex", gap: 14, marginTop: 26 }}>
          <Chip>No contract approvals</Chip>
          <Chip tone="plain">Gas paid in HYPE</Chip>
        </div>
      </Rise>
    </AbsoluteFill>
  );
}

const CHECKS = [
  ["Liquidity locked", "Whole supply sits in the launcher's pool. It can't be withdrawn.", "ok"],
  ["Supply fixed", "1,000,000,000 tokens. No mint function.", "ok"],
  ["Owner powers", "The creator can lower the trading tax. It can't be raised.", "warn"],
  ["Trading tax", "2% on buys, 2% on sells.", "ok"],
  ["Holder concentration", "Top 10 wallets hold 31.4% of supply.", "warn"],
  ["Launch sniping", "3 wallets bought 7.8% in the first block.", "warn"],
  ["Creator selling", "The creator has sold 12% of their opening buy.", "ok"],
] as const;

function TokenCheck() {
  const f = useCurrentFrame();
  const score = useCount(70, 30, 60);
  const arc = (score / 100) * 270;
  const r = 150;
  const polar = (deg: number) => {
    const a = ((deg - 225) * Math.PI) / 180;
    return [180 + r * Math.cos(a), 180 + r * Math.sin(a)];
  };
  const path = (deg: number) => {
    const [x0, y0] = polar(0);
    const [x1, y1] = polar(Math.max(0.01, deg));
    return `M ${x0} ${y0} A ${r} ${r} 0 ${deg > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  return (
    <AbsoluteFill style={{ padding: "150px 150px 0", flexDirection: "row", gap: 80 }}>
      <div style={{ width: 560, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <Eyebrow delay={2}>ely_token · token check</Eyebrow>
        <div style={{ height: 22 }} />
        <Rise delay={8}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 58, letterSpacing: "-0.035em", lineHeight: 1.06, color: C.fg }}>Seven on-chain checks for any launchpad token.</div>
        </Rise>
        <Rise delay={20} style={{ alignSelf: "center", marginTop: 30 }}>
          <div style={{ position: "relative", width: 360, height: 330 }}>
            <svg width={360} height={360}>
              <path d={path(270)} stroke={C.line} strokeWidth={22} fill="none" strokeLinecap="round" />
              <path d={path(arc)} stroke={C.amber} strokeWidth={22} fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 12px ${C.amber})` }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingBottom: 20 }}>
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 96, letterSpacing: "-0.05em", color: C.fg }}>{Math.round(score)}</div>
              <div style={{ fontFamily: MONO, fontSize: 24, color: C.amber, opacity: f > 90 ? 1 : 0 }}>CAUTION · LUMEN</div>
            </div>
          </div>
        </Rise>
      </div>
      <Panel style={{ flex: 1, padding: "14px 38px" }}>
        {CHECKS.map(([t, b, s], i) => {
          const at = 34 + i * 16;
          return (
            <Rise key={t} delay={at}>
              <div style={{ display: "flex", gap: 22, alignItems: "flex-start", padding: "17px 0", borderBottom: i < CHECKS.length - 1 ? `1px solid ${C.line}` : "none" }}>
                <div style={{ paddingTop: 4 }}>{s === "ok" ? <Check size={32} /> : <Warn size={32} />}</div>
                <div>
                  <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 29, color: C.fg }}>{t}</div>
                  <div style={{ fontFamily: SANS, fontSize: 23, color: C.muted, marginTop: 4 }}>{b}</div>
                </div>
              </div>
            </Rise>
          );
        })}
      </Panel>
    </AbsoluteFill>
  );
}

function TokenPage() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/token.png"
        label="Elvarq · /token"
        keys={[
          { at: 0, cx: 960, cy: 430, z: 1 },
          { at: 40, cx: 960, cy: 430, z: 1 },
          { at: 110, cx: 750, cy: 560, z: 1.7 },
          { at: 170, cx: 750, cy: 560, z: 1.7 },
        ]}
        width={1340}
        height={680}
      >
        <Mark x={484} y={456} w={529} h={42} at={110} label="score + verdict" />
      </Shot>
      <Caption kicker="Shareable reports" title="Read-only. No wallet needed." body="Paste a contract, get the checks, share the link." delay={20} />
    </AbsoluteFill>
  );
}

function InChat() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/app-token.png"
        label="Elvarq · /app"
        keys={[
          { at: 0, cx: 930, cy: 420, z: 1.3 },
          { at: 80, cx: 930, cy: 640, z: 1.8 },
          { at: 160, cx: 930, cy: 640, z: 1.8 },
        ]}
        width={1340}
        height={680}
      >
        <Mark x={619} y={544} w={619} h={240} at={80} label="plain-language verdict" />
      </Shot>
      <Caption kicker="Or just ask in chat" title="/check 0x7a3f…9d1e" delay={20} />
    </AbsoluteFill>
  );
}

function Honest() {
  return (
    <AbsoluteFill style={{ padding: "0 150px", flexDirection: "row", alignItems: "center", gap: 90 }}>
      <Rise delay={2} y={40}>
        <Ghost size={280} />
      </Rise>
      <div>
        <Eyebrow delay={6} color={C.amber}>
          What the score means
        </Eyebrow>
        <div style={{ height: 22 }} />
        <Rise delay={12}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 68, letterSpacing: "-0.035em", lineHeight: 1.05, color: C.fg, maxWidth: 1100 }}>
            It describes the contract, not the price.
          </div>
        </Rise>
        <div style={{ height: 22 }} />
        <Lead delay={22} size={32}>
          Contract and holder checks only. Not a prediction, not financial advice.
        </Lead>
      </div>
    </AbsoluteFill>
  );
}

export const elysiumScenes: Scene[] = [
  { d: 120, el: <TitleCard eyebrow="Elvarq tech · 04 · chain 99901" lines={["built on", "elysium"]} sub="Sign in, top up and check tokens on Elysium. Gas in HYPE." /> },
  { d: 170, el: <ChainStats /> },
  { d: 210, el: <SignIn /> },
  { d: 200, el: <TopUp /> },
  { d: 220, el: <TokenCheck /> },
  { d: 190, el: <TokenPage /> },
  { d: 170, el: <InChat /> },
  { d: 130, el: <Honest /> },
  { d: 130, el: <EndCard /> },
];

export const Elysium = () => <Video scenes={elysiumScenes} chapter="04 · elysium" />;

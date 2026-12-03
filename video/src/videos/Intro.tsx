import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { C, MONO, SANS } from "../theme";
import { Caption, Chip, EndCard, Eyebrow, Ghost, Lead, Mark, Mega, Panel, Rise, Shot, Video, typed, type Scene } from "../kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TAGS = [
  { k: "wallet", v: "0x7a3f…8d05", x: -560, y: -210 },
  { k: "ip", v: "82.14.66.7", x: 470, y: -230 },
  { k: "device", v: "Chrome/131 · Windows", x: -600, y: 190 },
  { k: "user", v: "usr_29f81c", x: 500, y: 210 },
];

function ColdOpen() {
  const f = useCurrentFrame();
  const q = "ETH funding just flipped. Who's positioned?";
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 210, width: "100%", textAlign: "center", fontFamily: SANS, fontSize: 46, fontWeight: 600, color: C.fg, letterSpacing: "-0.02em" }}>
        <span style={{ opacity: interpolate(f, [6, 20], [0, 1], clamp) }}>Every question you ask an AI</span>
        <span style={{ color: C.red, opacity: interpolate(f, [70, 84], [0, 1], clamp) }}> also says who you are.</span>
      </div>
      <Rise delay={22}>
        <div style={{ padding: "28px 40px", borderRadius: "30px 30px 10px 30px", background: "rgba(232,251,246,0.06)", border: `1px solid ${C.line}`, fontFamily: SANS, fontSize: 44, color: C.fg }}>
          {typed(q, 26, f, 1.5) || " "}
        </div>
      </Rise>
      {TAGS.map((t, i) => {
        const at = 72 + i * 7;
        const p = interpolate(f, [at, at + 22], [0, 1], { ...clamp, easing: (x) => 1 - (1 - x) ** 3 });
        const jitter = Math.sin(f / 9 + i) * 6;
        return (
          <div key={t.k} style={{ position: "absolute", left: 960 + t.x * p - 140, top: 540 + t.y * p + jitter, opacity: p }}>
            <Chip tone="red" style={{ fontSize: 26, padding: "12px 22px" }}>
              <span style={{ opacity: 0.6 }}>{t.k}</span> {t.v}
            </Chip>
          </div>
        );
      })}
      {f > 100 &&
        TAGS.map((t, i) => (
          <svg key={`l${i}`} width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: interpolate(f, [100, 116], [0, 0.5], clamp) }}>
            <line x1={960} y1={540} x2={960 + t.x - 20} y2={540 + t.y + 20} stroke={C.red} strokeWidth={1.5} strokeDasharray="4 8" />
          </svg>
        ))}
    </AbsoluteFill>
  );
}

function Reveal() {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      {TAGS.map((t, i) => {
        const tt = Math.max(0, f - 4 - i * 3);
        return (
          <div
            key={t.k}
            style={{
              position: "absolute",
              left: 960 + t.x - 140 + (random(`rx${i}`) - 0.5) * tt * 4,
              top: 540 + t.y - tt * 5,
              opacity: Math.max(0, 1 - tt / 26),
              filter: `blur(${tt / 4}px)`,
            }}
          >
            <Chip tone="red" style={{ fontSize: 26, padding: "12px 22px" }}>
              <span style={{ opacity: 0.6 }}>{t.k}</span> {t.v}
            </Chip>
          </div>
        );
      })}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <Rise delay={6} y={120}>
          <Ghost size={230} />
        </Rise>
        <Mega lines={["ask anything,", "unseen"]} size={170} delay={22} align="center" />
        <Rise delay={50}>
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: "0.24em", color: C.muted, textTransform: "uppercase", marginTop: 14 }}>The private AI layer for Hyperliquid & Elysium</div>
        </Rise>
      </div>
    </AbsoluteFill>
  );
}

function Hero() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/hero.png"
        label="Elvarq"
        keys={[
          { at: 0, cx: 960, cy: 470, z: 1.5 },
          { at: 130, cx: 960, cy: 520, z: 1.05 },
        ]}
        width={1340}
        height={680}
      />
      <Caption kicker="Meet Elvarq" title="An AI trading copilot that forgets who you are." body="Live funding, positions and token checks in every answer." delay={30} />
    </AbsoluteFill>
  );
}

function Pillar({
  n,
  title,
  body,
  chips,
  shot,
  keys,
  mark,
}: {
  n: string;
  title: string;
  body: string;
  chips: string[];
  shot: string;
  keys: { at: number; cx: number; cy: number; z: number }[];
  mark?: { x: number; y: number; w: number; h: number; at: number };
}) {
  return (
    <AbsoluteFill style={{ padding: "0 110px 0 150px", flexDirection: "row", alignItems: "center", gap: 70 }}>
      <div style={{ width: 600 }}>
        <Rise delay={2}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 120, letterSpacing: "-0.06em", color: "transparent", WebkitTextStroke: `2px ${C.accentLine}`, lineHeight: 1 }}>{n}</div>
        </Rise>
        <div style={{ height: 14 }} />
        <Rise delay={8}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 62, letterSpacing: "-0.035em", lineHeight: 1.04, color: C.fg }}>{title}</div>
        </Rise>
        <div style={{ height: 20 }} />
        <Lead delay={16} size={29}>
          {body}
        </Lead>
        <div style={{ height: 26 }} />
        <Rise delay={26}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {chips.map((c, i) => (
              <Chip key={c} tone={i === 0 ? "accent" : "plain"} style={{ fontSize: 19 }}>
                {c}
              </Chip>
            ))}
          </div>
        </Rise>
      </div>
      <Shot src={shot} keys={keys} width={1060} height={640} delay={6}>
        {mark && <Mark {...mark} />}
      </Shot>
    </AbsoluteFill>
  );
}

function Security() {
  const tiles = [
    ["Prompts stored", "None"],
    ["Server request log", "route · status · ms"],
    ["Trading access", "None"],
  ];
  return (
    <AbsoluteFill style={{ padding: "0 150px", justifyContent: "center" }}>
      <Eyebrow delay={2}>Security & transparency</Eyebrow>
      <div style={{ height: 26 }} />
      <Mega lines={["trust nothing.", "verify everything"]} size={128} delay={6} />
      <div style={{ height: 60 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 26 }}>
        {tiles.map(([k, v], i) => (
          <Rise key={k} delay={30 + i * 8} y={40}>
            <Panel style={{ padding: "30px 34px" }}>
              <div style={{ fontFamily: MONO, fontSize: 19, color: C.faint, letterSpacing: "0.16em", textTransform: "uppercase" }}>{k}</div>
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 50, letterSpacing: "-0.03em", color: C.fg, marginTop: 14 }}>{v}</div>
            </Panel>
          </Rise>
        ))}
      </div>
    </AbsoluteFill>
  );
}

export const introScenes: Scene[] = [
  { d: 150, el: <ColdOpen /> },
  { d: 140, el: <Reveal /> },
  { d: 150, el: <Hero /> },
  {
    d: 165,
    el: (
      <Pillar
        n="01"
        title="Identity stripped on our server."
        body="Wallet, IP, device and user ID are removed before the question goes anywhere. One shared key. Zero-retention providers."
        chips={["0 identity fields", "data_collection: deny"]}
        shot="shots/inspector.png"
        keys={[
          { at: 0, cx: 960, cy: 470, z: 1.15 },
          { at: 110, cx: 1310, cy: 500, z: 1.9 },
        ]}
        mark={{ x: 1100, y: 372, w: 420, h: 250, at: 100 }}
      />
    ),
  },
  {
    d: 165,
    el: (
      <Pillar
        n="02"
        title="Real data, not memory."
        body="Read-only tools pull funding, open interest, positions and token risk from Hyperliquid and Elysium as you ask."
        chips={["hl_market", "hl_funding_history", "hl_positions", "ely_token"]}
        shot="shots/app-answer.png"
        keys={[
          { at: 0, cx: 960, cy: 540, z: 1 },
          { at: 110, cx: 930, cy: 300, z: 1.6 },
        ]}
      />
    ),
  },
  {
    d: 165,
    el: (
      <Pillar
        n="03"
        title="A receipt on every answer."
        body="Generation ID, exact tokens and cost, checkable in one click against OpenRouter's own record."
        chips={["verify with OpenRouter", "list prices"]}
        shot="shots/receipts.png"
        keys={[
          { at: 0, cx: 960, cy: 540, z: 1 },
          { at: 110, cx: 1000, cy: 690, z: 1.5 },
        ]}
      />
    ),
  },
  {
    d: 165,
    el: (
      <Pillar
        n="04"
        title="Built on Elysium."
        body="Sign in with your wallet, top up with a plain HYPE transfer, and run seven on-chain checks on any launchpad token."
        chips={["chain 99901", "gas in HYPE", "SIWE"]}
        shot="shots/token.png"
        keys={[
          { at: 0, cx: 960, cy: 480, z: 1 },
          { at: 110, cx: 760, cy: 600, z: 1.55 },
        ]}
      />
    ),
  },
  { d: 150, el: <Security /> },
  { d: 150, el: <EndCard /> },
];

export const Intro = () => <Video scenes={introScenes} />;

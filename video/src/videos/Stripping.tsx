import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { C, MONO, SANS } from "../theme";
import {
  Caption,
  Chip,
  EndCard,
  Eyebrow,
  Ghost,
  Lead,
  Mark,
  Panel,
  Rise,
  Shot,
  TitleCard,
  Video,
  useSpring,
  type Scene,
} from "../kit";

const IDENTITY = [
  ["user", '"usr_29f81c"'],
  ["wallet", '"0x7a3f…8d05"'],
  ["x-forwarded-for", '"82.14.66.7"'],
  ["user-agent", '"Chrome/131 · Windows"'],
] as const;

const QUESTION = "ETH funding just flipped. Who's positioned?";

/** The JSON body an AI provider receives. `strip` (frame) strikes identity out and adds Elvarq's lines. */
function RequestBody({ strip }: { strip: number | null }) {
  const f = useCurrentFrame();
  const line = { fontFamily: MONO, fontSize: 30, lineHeight: 1.75, whiteSpace: "pre" as const };
  return (
    <Panel glow style={{ padding: "34px 44px", width: 1040 }}>
      <div style={{ ...line, fontSize: 22, color: C.faint, marginBottom: 6 }}>POST /v1/chat/completions</div>
      <div style={{ ...line, color: C.muted }}>{"{"}</div>
      {IDENTITY.map(([k, v], i) => {
        const at = (strip ?? 0) + i * 7;
        const cut = strip === null ? 0 : interpolate(f, [at, at + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const appear = useSpring(4 + i * 5);
        return (
          <div key={k} style={{ ...line, position: "relative", opacity: appear * (1 - cut * 0.6), color: C.red, paddingLeft: 34 }}>
            <span>"{k}": {v},</span>
            <span style={{ position: "absolute", left: 28, top: "52%", height: 3, width: `${cut * (k.length + v.length + 5) * 18}px`, background: C.red, boxShadow: `0 0 10px ${C.red}` }} />
          </div>
        );
      })}
      {strip !== null && (
        <>
          <Rise delay={strip + 34}>
            <div style={{ ...line, color: C.accent, paddingLeft: 34 }}>"api_key": "elvarq-shared-key",</div>
          </Rise>
          <Rise delay={strip + 42}>
            <div style={{ ...line, color: C.accent, paddingLeft: 34 }}>"provider": {"{"} "data_collection": "deny" {"}"},</div>
          </Rise>
        </>
      )}
      <div style={{ ...line, color: C.fg, paddingLeft: 34, opacity: useSpring(26) }}>
        "messages": [{"{"} "content":
        <br />
        {"    "}"{QUESTION}" {"}"}]
      </div>
      <div style={{ ...line, color: C.muted }}>{"}"}</div>
    </Panel>
  );
}

function Problem() {
  return (
    <AbsoluteFill style={{ padding: "150px 150px", flexDirection: "row", gap: 80, alignItems: "center" }}>
      <div style={{ width: 560 }}>
        <Eyebrow delay={2} color={C.red}>
          Ordinary AI app
        </Eyebrow>
        <div style={{ height: 26 }} />
        <Rise delay={8}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: "-0.035em", lineHeight: 1.05, color: C.fg }}>
            Your question travels with your identity.
          </div>
        </Rise>
        <div style={{ height: 24 }} />
        <Lead delay={18} size={30}>
          Wallet, IP address, device and account ID ride along with every prompt. The provider can stitch your questions together.
        </Lead>
      </div>
      <RequestBody strip={null} />
    </AbsoluteFill>
  );
}

const NODES = [
  { t: "Your browser", s: "Over TLS", icon: "◎" },
  { t: "Elvarq server", s: "Identity stripped", icon: "✦" },
  { t: "One shared key", s: "Looks like everyone", icon: "⚿" },
  { t: "Model provider", s: "Zero retention", icon: "◇" },
];

function Pipeline() {
  const f = useCurrentFrame();
  const xs = [250, 730, 1190, 1670];
  const y = 500;
  const travel = interpolate(f, [40, 230], [0, 3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const seg = Math.min(2, Math.floor(travel));
  const px = xs[seg] + (xs[seg + 1] - xs[seg]) * (travel - seg);
  const stripAt = 92;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 170, width: "100%", textAlign: "center" }}>
        <Eyebrow delay={2}>The path of one question</Eyebrow>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <line x1={xs[0]} y1={y} x2={xs[3]} y2={y} stroke="rgba(232,251,246,0.12)" strokeWidth={2} strokeDasharray="6 10" />
        <line x1={xs[0]} y1={y} x2={px} y2={y} stroke={C.accent} strokeWidth={3} style={{ filter: `drop-shadow(0 0 8px ${C.accent})` }} />
      </svg>
      {NODES.map((n, i) => {
        const lit = travel >= i - 0.05;
        return (
          <div key={i} style={{ position: "absolute", left: xs[i] - 160, top: y - 90, width: 320 }}>
            <Rise delay={8 + i * 6}>
              <Panel glow={lit} style={{ height: 180, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
                <div style={{ fontSize: 46, color: lit ? C.accent : C.faint }}>{n.icon}</div>
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 31, color: C.fg }}>{n.t}</div>
                <div style={{ fontFamily: MONO, fontSize: 19, color: lit ? C.accent : C.faint, letterSpacing: "0.06em" }}>{n.s}</div>
              </Panel>
            </Rise>
          </div>
        );
      })}
      {f > 36 && (
        <div style={{ position: "absolute", left: px - 26, top: y - 26, width: 52, height: 52, borderRadius: 99, background: C.accent, boxShadow: `0 0 40px ${C.accent}, 0 0 90px rgba(125,251,216,0.6)` }} />
      )}
      {IDENTITY.map(([k], i) => {
        const before = f < stripAt;
        const t = Math.max(0, f - stripAt - i * 4);
        const ox = [-150, 20, -250, 20][i];
        const oy = [120, 120, 186, 186][i];
        const x = before ? px + ox : xs[1] + ox + Math.sin(t / 7 + i) * 10 + (random(`dx${i}`) - 0.5) * t * 3;
        const yy = before ? y + oy : y + oy - t * 6.5;
        const o = before ? (f > 36 ? 1 : 0) : Math.max(0, 1 - t / 34);
        return (
          <div key={k} style={{ position: "absolute", left: x, top: yy, opacity: o, filter: `blur(${before ? 0 : t / 5}px)` }}>
            <Chip tone="red">{k}</Chip>
          </div>
        );
      })}
      <div style={{ position: "absolute", top: 800, width: "100%", textAlign: "center" }}>
        {[
          [0, 70, "You ask in plain words, from your browser."],
          [70, 140, "Our server removes wallet, IP, device and user ID."],
          [140, 196, "Every request goes out under one shared key."],
          [196, 400, "The router only uses providers that don't store or train on prompts."],
        ].map(([a, b, text]) => {
          const o = interpolate(f, [a as number, (a as number) + 10, (b as number) - 8, b as number], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div key={a} style={{ position: "absolute", width: "100%", opacity: o, fontFamily: SANS, fontSize: 42, fontWeight: 600, color: C.fg, letterSpacing: "-0.02em" }}>
              {text}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

function After() {
  return (
    <AbsoluteFill style={{ padding: "150px 150px", flexDirection: "row", gap: 80, alignItems: "center" }}>
      <div style={{ width: 560 }}>
        <Eyebrow delay={2}>Through Elvarq</Eyebrow>
        <div style={{ height: 26 }} />
        <Rise delay={8}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: "-0.035em", lineHeight: 1.05, color: C.fg }}>
            Only the question leaves our server.
          </div>
        </Rise>
        <div style={{ height: 30 }} />
        <Rise delay={70}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-start" }}>
            <Chip>0 identity fields</Chip>
            <Chip>data_collection: deny</Chip>
            <Chip tone="plain">chats stay in your browser</Chip>
          </div>
        </Rise>
      </div>
      <RequestBody strip={14} />
    </AbsoluteFill>
  );
}

function Inspector() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/inspector.png"
        label="Elvarq · request inspector"
        keys={[
          { at: 0, cx: 960, cy: 470, z: 1.05 },
          { at: 60, cx: 960, cy: 470, z: 1.3 },
          { at: 130, cx: 1310, cy: 500, z: 2.0 },
          { at: 190, cx: 1310, cy: 500, z: 2.0 },
        ]}
        width={1340}
        height={680}
      >
        <Mark x={1100} y={372} w={420} h={250} at={140} label="what the provider receives" />
      </Shot>
      <Caption kicker="Try it on the site" title="The request inspector shows every step." body="Press “Send question” and watch the identity fields drop out." delay={20} />
    </AbsoluteFill>
  );
}

function Limits() {
  return (
    <AbsoluteFill style={{ padding: "0 150px", flexDirection: "row", alignItems: "center", gap: 90 }}>
      <Rise delay={2} y={40}>
        <Ghost size={300} />
      </Rise>
      <div>
        <Eyebrow delay={6} color={C.amber}>
          Honest limit
        </Eyebrow>
        <div style={{ height: 24 }} />
        <Rise delay={12}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 70, letterSpacing: "-0.035em", lineHeight: 1.05, color: C.fg, maxWidth: 1100 }}>
            Stripping hides who asked, not what you wrote.
          </div>
        </Rise>
        <div style={{ height: 24 }} />
        <Lead delay={22} size={34}>
          The model reads your question to answer it. Don't paste your own address or name into it.
        </Lead>
      </div>
    </AbsoluteFill>
  );
}

export const strippingScenes: Scene[] = [
  { d: 120, el: <TitleCard eyebrow="Elvarq tech · 01" lines={["identity", "stripping"]} sub="Your question leaves. You don't." /> },
  { d: 160, el: <Problem /> },
  { d: 260, el: <Pipeline /> },
  { d: 170, el: <After /> },
  { d: 210, el: <Inspector /> },
  { d: 140, el: <Limits /> },
  { d: 130, el: <EndCard /> },
];

export const Stripping = () => <Video scenes={strippingScenes} chapter="01 · identity stripping" />;

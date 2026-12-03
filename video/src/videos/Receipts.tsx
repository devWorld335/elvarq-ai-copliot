import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, MONO, SANS } from "../theme";
import { Caption, Check, Chip, EndCard, Eyebrow, Ghost, Lead, Mark, Panel, Rise, Shot, TitleCard, Video, typed, useCount, type Scene } from "../kit";

const GEN = "gen-4218-3e0d";

function Row({ k, v, delay, accent = false }: { k: string; v: string; delay: number; accent?: boolean }) {
  return (
    <Rise delay={delay}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "16px 0", borderBottom: `1px solid ${C.line}` }}>
        <span style={{ fontFamily: SANS, fontSize: 28, color: C.muted }}>{k}</span>
        <span style={{ fontFamily: MONO, fontSize: 32, color: accent ? C.accent : C.fg }}>{v}</span>
      </div>
    </Rise>
  );
}

function Build() {
  const f = useCurrentFrame();
  const tin = useCount(1800, 50, 40);
  const tout = useCount(420, 60, 40);
  const total = useCount(0.0039, 150, 40);
  return (
    <AbsoluteFill style={{ padding: "150px 150px 0", flexDirection: "row", gap: 90 }}>
      <div style={{ width: 620 }}>
        <Eyebrow delay={2}>Every answer carries a receipt</Eyebrow>
        <div style={{ height: 24 }} />
        <Rise delay={8}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 62, letterSpacing: "-0.035em", lineHeight: 1.06, color: C.fg }}>
            The provider's own numbers, itemised.
          </div>
        </Rise>
        <div style={{ height: 24 }} />
        <Lead delay={18} size={30}>
          Generation ID, exact token counts, and the cost the provider reported for that answer.
        </Lead>
      </div>
      <Rise delay={14} y={50} style={{ flex: 1 }}>
        <Panel glow style={{ padding: "34px 44px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontFamily: MONO, fontSize: 21, color: C.faint, letterSpacing: "0.16em" }}>RECEIPT</span>
            <Chip>Claude Haiku 5.5</Chip>
          </div>
          <Row k="Generation ID" v={typed(GEN, 26, f, 0.8) || " "} delay={20} />
          <Row k="Tokens in" v={Math.round(tin).toLocaleString("en-US")} delay={44} />
          <Row k="Tokens out" v={Math.round(tout).toLocaleString("en-US")} delay={54} />
          <Row k="Input · $1 per million" v="1,800 × $1/M = $0.00180" delay={96} />
          <Row k="Output · $5 per million" v="420 × $5/M = $0.00210" delay={112} />
          <Rise delay={140}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 24 }}>
              <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, color: C.fg }}>This answer cost</span>
              <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 84, letterSpacing: "-0.04em", color: C.accent, textShadow: "0 0 40px rgba(125,251,216,0.45)" }}>
                ${total.toFixed(4)}
              </span>
            </div>
          </Rise>
        </Panel>
      </Rise>
    </AbsoluteFill>
  );
}

function Verify() {
  const f = useCurrentFrame();
  const rows = [
    ["Tokens in", "1,800", "1,800"],
    ["Tokens out", "420", "420"],
    ["Cost", "$0.00390", "$0.00390"],
  ];
  return (
    <AbsoluteFill style={{ padding: "150px 150px 0", alignItems: "center" }}>
      <Eyebrow delay={2}>One click to verify</Eyebrow>
      <div style={{ height: 24 }} />
      <Rise delay={8}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: "-0.035em", color: C.fg, textAlign: "center" }}>
          Ours, next to OpenRouter's own record.
        </div>
      </Rise>
      <div style={{ height: 50 }} />
      <Rise delay={18} y={40}>
        <Panel glow style={{ width: 1200, padding: "30px 44px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr 70px", fontFamily: MONO, fontSize: 20, color: C.faint, letterSpacing: "0.14em", paddingBottom: 14, borderBottom: `1px solid ${C.line}` }}>
            <span>FIELD · {GEN}</span>
            <span style={{ textAlign: "right" }}>ELVARQ</span>
            <span style={{ textAlign: "right" }}>OPENROUTER</span>
            <span />
          </div>
          {rows.map(([k, a, b], i) => {
            const at = 40 + i * 22;
            return (
              <div key={k} style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr 70px", alignItems: "center", padding: "22px 0", borderBottom: `1px solid ${C.line}` }}>
                <span style={{ fontFamily: SANS, fontSize: 32, color: C.muted }}>{k}</span>
                <span style={{ fontFamily: MONO, fontSize: 34, color: C.fg, textAlign: "right" }}>{a}</span>
                <span style={{ fontFamily: MONO, fontSize: 34, color: C.fg, textAlign: "right", opacity: f > at ? 1 : 0.15 }}>{f > at ? b : "…"}</span>
                <span style={{ display: "flex", justifyContent: "flex-end" }}>{f > at + 8 && <Check size={36} />}</span>
              </div>
            );
          })}
          <Rise delay={118}>
            <div style={{ marginTop: 26, padding: "20px 0", borderRadius: 18, background: C.accentSoft, border: `1px solid ${C.accentLine}`, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 34, color: C.accent }}>
              ✓ Matches OpenRouter's record
            </div>
          </Rise>
        </Panel>
      </Rise>
    </AbsoluteFill>
  );
}

function OnSite() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/receipts.png"
        label="elvarq · receipts"
        keys={[
          { at: 0, cx: 960, cy: 540, z: 1 },
          { at: 40, cx: 960, cy: 540, z: 1 },
          { at: 100, cx: 960, cy: 690, z: 1.45 },
          { at: 150, cx: 1340, cy: 660, z: 2.1 },
          { at: 200, cx: 1340, cy: 660, z: 2.1 },
        ]}
        width={1340}
        height={680}
      >
        <Mark x={1170} y={575} w={350} h={190} at={150} label="checked line by line" />
      </Shot>
      <Caption kicker="Receipt calculator" title="Try any model and token count on the site." delay={20} />
    </AbsoluteFill>
  );
}

function InChat() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/app-answer.png"
        label="elvarq · /app"
        keys={[
          { at: 0, cx: 930, cy: 700, z: 1.4 },
          { at: 70, cx: 930, cy: 815, z: 2.3 },
          { at: 170, cx: 930, cy: 815, z: 2.3 },
        ]}
        width={1340}
        height={680}
      >
        <Mark x={622} y={797} w={616} h={38} at={70} label="receipt under every answer" />
      </Shot>
      <Caption kicker="In the chat" title="Model, tokens, cost and a Verify button." delay={20} />
    </AbsoluteFill>
  );
}

function Keeps() {
  const rows = [
    ["Your question", "Read to answer, then dropped", true],
    ["Chat history", "Only in your browser", true],
    ["IP address and device", "Never logged, never sent", true],
    ["Receipts", "Model, tokens, cost, time, generation ID", false],
  ] as const;
  return (
    <AbsoluteFill style={{ padding: "0 150px", flexDirection: "row", alignItems: "center", gap: 80 }}>
      <div style={{ width: 640 }}>
        <Eyebrow delay={2}>What Elvarq keeps</Eyebrow>
        <div style={{ height: 24 }} />
        <Rise delay={8}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 68, letterSpacing: "-0.035em", lineHeight: 1.04, color: C.fg }}>
            The bill. Never the conversation.
          </div>
        </Rise>
        <div style={{ height: 40 }} />
        <Rise delay={20} y={30}>
          <Ghost size={170} />
        </Rise>
      </div>
      <Panel style={{ flex: 1, padding: "16px 40px" }}>
        {rows.map(([k, v, gone], i) => (
          <Rise key={k} delay={16 + i * 8}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "26px 0", borderBottom: i < 3 ? `1px solid ${C.line}` : "none" }}>
              <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 32, color: C.fg }}>{k}</span>
              <span style={{ fontFamily: SANS, fontSize: 27, color: gone ? C.accent : C.muted }}>{v}</span>
            </div>
          </Rise>
        ))}
      </Panel>
    </AbsoluteFill>
  );
}

export const receiptsScenes: Scene[] = [
  { d: 120, el: <TitleCard eyebrow="Elvarq tech · 03" lines={["don't trust the bill.", "check it"]} sub="Verifiable receipts on every answer." size={128} /> },
  { d: 230, el: <Build /> },
  { d: 200, el: <Verify /> },
  { d: 220, el: <OnSite /> },
  { d: 180, el: <InChat /> },
  { d: 160, el: <Keeps /> },
  { d: 130, el: <EndCard /> },
];

export const Receipts = () => <Video scenes={receiptsScenes} chapter="03 · receipts" />;

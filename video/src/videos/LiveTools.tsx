import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, MONO, SANS } from "../theme";
import { Caption, Chip, EndCard, Eyebrow, Ghost, Lead, Mark, Panel, Rise, Shot, TitleCard, Video, typed, useCount, type Scene } from "../kit";

const TOOLS = [
  { id: "hl_market", t: "Market snapshot", b: "Price, open interest, volume and funding for any Hyperliquid perp.", src: "Hyperliquid info API" },
  { id: "hl_funding_history", t: "Funding history", b: "Hourly funding with streaks and annualised rates, so a flip is obvious.", src: "Hyperliquid info API" },
  { id: "hl_positions", t: "Largest positions", b: "Who is positioned, at what leverage, and where they get liquidated.", src: "Hyperliquid" },
  { id: "ely_token", t: "Token check", b: "Seven on-chain checks for any Elysium launchpad token.", src: "Elysium RPC · chain 99901" },
];

function Toolbox() {
  return (
    <AbsoluteFill style={{ padding: "150px 150px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Eyebrow delay={2}>Four live tools</Eyebrow>
        <Rise delay={6}>
          <Chip>READ-ONLY</Chip>
        </Rise>
      </div>
      <div style={{ height: 22 }} />
      <Rise delay={8}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: "-0.035em", color: C.fg, maxWidth: 1300, lineHeight: 1.06 }}>
          Answers are built from data fetched at the moment you ask.
        </div>
      </Rise>
      <div style={{ height: 56 }} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        {TOOLS.map((tool, i) => (
          <Rise key={tool.id} delay={22 + i * 9} y={40}>
            <Panel glow={i === 3} style={{ padding: "30px 36px", height: 210 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ fontFamily: MONO, fontSize: 20, color: C.faint }}>0{i + 1}</span>
                <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 36, color: C.fg }}>{tool.t}</span>
                <span style={{ fontFamily: MONO, fontSize: 19, color: C.accent, padding: "4px 12px", borderRadius: 8, background: C.accentSoft }}>{tool.id}</span>
              </div>
              <div style={{ fontFamily: SANS, fontSize: 27, color: C.muted, marginTop: 14, lineHeight: 1.4 }}>{tool.b}</div>
              <div style={{ fontFamily: MONO, fontSize: 18, color: C.faint, marginTop: 14 }}>source · {tool.src}</div>
            </Panel>
          </Rise>
        ))}
      </div>
    </AbsoluteFill>
  );
}

const Q = "ETH funding just flipped. Who's positioned?";

function Flow() {
  const f = useCurrentFrame();
  const calls = [
    { at: 70, name: 'hl_funding_history("ETH")' },
    { at: 92, name: 'hl_positions("ETH")' },
  ];
  const funding = useCount(0.0021, 130, 40);
  const annual = useCount(18.4, 130, 40);
  const oi = useCount(1.82, 136, 40);
  const answerAt = 190;
  const answer = "Funding has been negative for 26 hours. Shorts are paying longs, and the largest shorts sit near $3,830 liquidation.";
  return (
    <AbsoluteFill style={{ padding: "150px 150px 0", flexDirection: "row", gap: 70 }}>
      <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 26 }}>
        <Eyebrow delay={2}>One question, step by step</Eyebrow>
        <Rise delay={6}>
          <div style={{ alignSelf: "flex-end", display: "flex", justifyContent: "flex-end" }}>
            <div style={{ padding: "22px 30px", borderRadius: "26px 26px 8px 26px", background: "rgba(125,251,216,0.12)", border: `1px solid ${C.accentLine}`, fontFamily: SANS, fontSize: 32, color: C.fg }}>
              {typed(Q, 10, f, 1.6)}
            </div>
          </div>
        </Rise>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 20, marginTop: 10 }}>
          <Ghost size={90} />
          <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingTop: 10 }}>
            {f > 55 && f < 70 && <div style={{ fontFamily: MONO, fontSize: 24, color: C.faint }}>choosing tools…</div>}
            {calls.map((c) =>
              f >= c.at ? (
                <Rise key={c.name}>
                  <Chip>
                    <span style={{ color: C.faint }}>call</span> {c.name}
                    {f > c.at + 34 ? <span style={{ color: C.accent }}>✓</span> : <span style={{ color: C.faint }}>…</span>}
                  </Chip>
                </Rise>
              ) : null,
            )}
            {f >= answerAt && (
              <div style={{ fontFamily: SANS, fontSize: 31, lineHeight: 1.45, color: C.fg, maxWidth: 620 }}>{typed(answer, answerAt, f, 2.2)}</div>
            )}
          </div>
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 22, paddingTop: 60 }}>
        <Rise delay={110}>
          <Panel glow style={{ padding: "28px 34px" }}>
            <div style={{ fontFamily: MONO, fontSize: 19, color: C.faint, letterSpacing: "0.14em" }}>HL_FUNDING_HISTORY · ETH-PERP</div>
            <div style={{ display: "flex", gap: 46, marginTop: 18 }}>
              {[
                ["Funding / h", `−${funding.toFixed(4)}%`, C.red],
                ["Annualised", `−${annual.toFixed(1)}%`, C.red],
                ["Open interest", `$${oi.toFixed(2)}B`, C.fg],
              ].map(([k, v, col]) => (
                <div key={k}>
                  <div style={{ fontFamily: SANS, fontSize: 21, color: C.faint }}>{k}</div>
                  <div style={{ fontFamily: MONO, fontSize: 42, color: col, marginTop: 6 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ position: "relative", display: "flex", gap: 6, height: 100, marginTop: 24 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 50, height: 1, background: C.line }} />
              {Array.from({ length: 24 }, (_, i) => {
                const v = 0.9 - i / 12;
                const grow = interpolate(f, [130 + i * 1.5, 150 + i * 1.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
                const h = Math.max(2, Math.abs(v) * 46 * grow);
                return (
                  <div key={i} style={{ flex: 1, position: "relative" }}>
                    <div style={{ position: "absolute", left: 0, right: 0, height: h, top: v > 0 ? 50 - h : 50, background: v > 0 ? C.accent : C.red, opacity: 0.85, borderRadius: 3 }} />
                  </div>
                );
              })}
            </div>
          </Panel>
        </Rise>
        <Rise delay={128}>
          <Panel style={{ padding: "24px 34px" }}>
            <div style={{ fontFamily: MONO, fontSize: 19, color: C.faint, letterSpacing: "0.14em" }}>HL_POSITIONS · ETH</div>
            <div style={{ display: "flex", height: 16, borderRadius: 9, overflow: "hidden", marginTop: 18 }}>
              <div style={{ width: `${31 * useCount(1, 150, 30)}%`, background: C.accent }} />
              <div style={{ flex: 1, background: C.red, opacity: 0.85 }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 22, marginTop: 12 }}>
              <span style={{ color: C.accent }}>Long $27.23M</span>
              <span style={{ color: C.red }}>Short $59.74M</span>
            </div>
          </Panel>
        </Rise>
        <Rise delay={150}>
          <div style={{ fontFamily: SANS, fontSize: 19, color: C.faint }}>Illustrative figures from the app's demo data.</div>
        </Rise>
      </div>
    </AbsoluteFill>
  );
}

function InApp() {
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
      <Shot
        src="shots/app-answer.png"
        label="elvarq · /app"
        keys={[
          { at: 0, cx: 960, cy: 540, z: 1 },
          { at: 50, cx: 960, cy: 540, z: 1 },
          { at: 110, cx: 930, cy: 210, z: 1.7 },
          { at: 170, cx: 930, cy: 210, z: 1.7 },
          { at: 230, cx: 1740, cy: 300, z: 1.9 },
          { at: 290, cx: 1740, cy: 300, z: 1.9 },
        ]}
        width={1340}
        height={680}
      >
        <Mark x={619} y={47} w={619} h={300} at={110} label="raw data next to the answer" />
        <Mark x={1584} y={94} w={328} h={360} at={230} label="live market panel" />
      </Shot>
      <Caption kicker="In the app" title="The raw data sits next to every answer." body="So you can check the numbers yourself, not take the model's word." delay={20} />
    </AbsoluteFill>
  );
}

function ReadOnly() {
  return (
    <AbsoluteFill style={{ padding: "0 150px", flexDirection: "row", alignItems: "center", gap: 90 }}>
      <div style={{ flex: 1 }}>
        <Eyebrow delay={4}>Safety by design</Eyebrow>
        <div style={{ height: 24 }} />
        <Rise delay={10}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 76, letterSpacing: "-0.035em", lineHeight: 1.04, color: C.fg }}>
            Every tool reads.
            <br />
            None can sign or trade.
          </div>
        </Rise>
        <div style={{ height: 24 }} />
        <Lead delay={20} size={34}>
          Elvarq has no trading access and never asks for contract approvals.
        </Lead>
      </div>
      <Rise delay={8} y={40}>
        <Ghost size={300} />
      </Rise>
    </AbsoluteFill>
  );
}

export const liveToolsScenes: Scene[] = [
  { d: 120, el: <TitleCard eyebrow="Elvarq tech · 02" lines={["real data,", "not memory"]} sub="Live Hyperliquid and Elysium data in every answer." /> },
  { d: 200, el: <Toolbox /> },
  { d: 300, el: <Flow /> },
  { d: 310, el: <InApp /> },
  { d: 140, el: <ReadOnly /> },
  { d: 130, el: <EndCard /> },
];

export const LiveTools = () => <Video scenes={liveToolsScenes} chapter="02 · live tools" />;

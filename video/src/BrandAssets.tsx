import { AbsoluteFill } from "remotion";
import { C, MONO, SANS } from "./theme";
import { Chip, Ghost, LogoMark } from "./kit";

const glow = (x: string, y: string, a = 0.28) =>
  `radial-gradient(circle at ${x} ${y}, rgba(125,251,216,${a}) 0%, rgba(60,160,140,${a * 0.35}) 32%, transparent 62%)`;

function Night({ children, glowAt = ["50%", "50%"] as [string, string] }: { children: React.ReactNode; glowAt?: [string, string] }) {
  return (
    <AbsoluteFill style={{ background: `${glow(glowAt[0], glowAt[1])}, ${C.bg}` }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(0,0,0,0.55) 100%)" }} />
      {children}
    </AbsoluteFill>
  );
}

const wordmark = (size: number) => (
  <span
    style={{
      fontFamily: SANS,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: "-0.055em",
      lineHeight: 1,
      background: "linear-gradient(180deg, #ffffff 10%, #bff8e9 62%, rgba(125,251,216,0.75))",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
      paddingBottom: size * 0.08,
    }}
  >
    Elvarq
  </span>
);

/** X profile picture. X crops it to a circle, so everything sits inside the centre ~80%. */
export function XAvatar() {
  return (
    <Night glowAt={["50%", "52%"]}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 50 }}>
        <Ghost size={640} glow={1.2} />
      </AbsoluteFill>
    </Night>
  );
}

/** Ghost mark + wordmark, horizontal. */
export function Logo({ transparent = false }: { transparent?: boolean }) {
  const row = (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 70 }}>
      <Ghost size={330} glow={transparent ? 0 : 1} />
      {wordmark(300)}
    </AbsoluteFill>
  );
  return transparent ? row : <Night glowAt={["30%", "50%"]}>{row}</Night>;
}

/** Flat single-colour mark, for watermarks and small sizes. */
export function LogoMarkFlat() {
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <LogoMark size={900} color={C.accent} />
    </AbsoluteFill>
  );
}

/** X header (1500×500). The avatar covers the bottom-left, so content sits centre-right. */
export function XBanner() {
  return (
    <Night glowAt={["78%", "45%"]}>
      <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", padding: "0 110px 0 0", gap: 70 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 22 }}>
          <div style={{ fontFamily: MONO, fontSize: 20, letterSpacing: "0.26em", color: C.muted, textTransform: "uppercase" }}>
            The private AI layer for Hyperliquid & Elysium
          </div>
          <div
            style={{
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: 118,
              letterSpacing: "-0.058em",
              lineHeight: 0.92,
              textAlign: "right",
              background: "linear-gradient(180deg, #ffffff 10%, #bff8e9 62%, rgba(125,251,216,0.6))",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              filter: "drop-shadow(0 0 30px rgba(125,251,216,0.2))",
              paddingBottom: 8,
            }}
          >
            ask anything,
            <br />
            unseen<span style={{ color: C.accent, WebkitTextFillColor: C.accent, textShadow: `0 0 18px ${C.accent}` }}>.</span>
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
            <Chip style={{ fontSize: 18, padding: "8px 16px" }}>$ELQ</Chip>
            <Chip style={{ fontSize: 18, padding: "8px 16px" }}>Elysium · 99901</Chip>
            <Chip tone="plain" style={{ fontSize: 18, padding: "8px 16px" }}>
              0 prompts stored
            </Chip>
          </div>
        </div>
        <Ghost size={250} />
      </AbsoluteFill>
    </Night>
  );
}

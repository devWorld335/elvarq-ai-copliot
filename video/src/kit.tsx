import { createContext, useContext, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { C, MONO, SANS, SITE, TRANSITION } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

/** 0 → 1 over `len` frames starting at `start`, eased. */
export function useIn(start = 0, len = 18) {
  const f = useCurrentFrame();
  return interpolate(f, [start, start + len], [0, 1], { ...clamp, easing: ease });
}

/** Spring 0 → 1 starting at `delay`. */
export function useSpring(delay = 0, damping = 200) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping } });
}

/** Fades content in at the start and out at the end of its sequence. */
export function Rise({ delay = 0, children, style, y = 28 }: { delay?: number; children: ReactNode; style?: CSSProperties; y?: number }) {
  const p = useSpring(delay);
  return (
    <div style={{ opacity: p, transform: `translateY(${(1 - p) * y}px)`, filter: `blur(${(1 - p) * 8}px)`, ...style }}>{children}</div>
  );
}

/* ---------------- Atmosphere ---------------- */

export function Backdrop({ intensity = 1 }: { intensity?: number }) {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = f / 30;
  const blobs = [
    { x: 0.18 + 0.06 * Math.sin(t * 0.21), y: 0.92 + 0.05 * Math.cos(t * 0.17), r: 900, a: 0.2 },
    { x: 0.86 + 0.05 * Math.cos(t * 0.19), y: 0.1 + 0.06 * Math.sin(t * 0.23), r: 760, a: 0.11 },
    { x: 0.55 + 0.1 * Math.sin(t * 0.11 + 1), y: 0.5 + 0.08 * Math.cos(t * 0.15), r: 620, a: 0.06 },
  ];
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x * width - b.r,
            top: b.y * height - b.r,
            width: b.r * 2,
            height: b.r * 2,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(125,251,216,${b.a * intensity}) 0%, rgba(60,160,140,${b.a * 0.4 * intensity}) 38%, transparent 70%)`,
          }}
        />
      ))}
      {Array.from({ length: 6 }, (_, i) => {
        const x = 0.12 + i * 0.16 + 0.03 * Math.sin(t * 0.3 + i * 2);
        const sway = 4 * Math.sin(t * 0.4 + i);
        return (
          <div
            key={`v${i}`}
            style={{
              position: "absolute",
              left: x * width,
              top: -200,
              width: 120 + (i % 3) * 60,
              height: height + 400,
              transform: `skewX(${sway}deg)`,
              background: "linear-gradient(180deg, transparent, rgba(125,251,216,0.035) 45%, transparent)",
              filter: "blur(24px)",
              opacity: 0.6 + 0.4 * Math.sin(t * 0.5 + i * 1.3),
            }}
          />
        );
      })}
      {Array.from({ length: 80 }, (_, i) => {
        const speed = 14 + random(`s${i}`) * 34;
        const span = height + 80;
        const y = span - ((t * speed + random(`y${i}`) * span) % span) - 40;
        const x = random(`x${i}`) * width + Math.sin(t * 0.6 + i) * 14;
        const red = i % 13 === 0;
        const size = red ? 5 : 1.6 + random(`r${i}`) * 2.6;
        const o = (0.2 + 0.6 * Math.abs(Math.sin(t * 0.7 + i))) * intensity;
        return (
          <div
            key={`p${i}`}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: red ? 1 : "50%",
              background: red ? "transparent" : C.accent,
              border: red ? "1px solid rgba(255,122,122,0.55)" : undefined,
              boxShadow: red ? undefined : `0 0 ${size * 4}px rgba(125,251,216,0.7)`,
              opacity: red ? o * 0.6 : o,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 40%, rgba(0,0,0,0.7) 100%)" }} />
    </AbsoluteFill>
  );
}

export function Music() {
  const { durationInFrames } = useVideoConfig();
  return (
    <Audio
      src={staticFile("audio/bed.wav")}
      volume={(f) => 0.55 * interpolate(f, [0, 30, durationInFrames - 50, durationInFrames - 2], [0, 1, 1, 0], clamp)}
    />
  );
}

/* ---------------- Brand ---------------- */

const BODY =
  "M24 4C29.4 4 32 8.4 32 14V19.6C34.8 19.7 38 19.5 39.8 20.8C41.6 22.1 40.9 24.9 38.8 25.2C36.8 25.5 34.8 26.3 33.2 27.4C33.6 31.2 34.2 35.2 35.3 38.6" +
  "C35.9 40.4 34.6 42 33 41.3C31.4 40.6 30.2 42.8 28.3 42.7C26.4 42.6 25.7 40.6 24 40.8C22.3 40.6 21.6 42.6 19.7 42.7C17.8 42.8 16.6 40.6 15 41.3" +
  "C13.4 42 12.1 40.4 12.7 38.6C13.8 35.2 14.4 31.2 14.8 27.4C13.2 26.3 11.2 25.5 9.2 25.2C7.1 24.9 6.4 22.1 8.2 20.8C10 19.5 13.2 19.7 16 19.6V14C16 8.4 18.6 4 24 4Z";

/** The Elvarq mascot, driven by the frame: floats, tilts and blinks. Its eyes always look straight ahead. */
export function Ghost({ size = 200, glow = 1, tilt = 0, seed = 0 }: { size?: number; glow?: number; tilt?: number; seed?: number }) {
  const f = useCurrentFrame() + seed * 37;
  const bob = Math.sin(f / 17) * size * 0.045;
  const sway = Math.sin(f / 29) * 3 + tilt;
  const cycle = f % 118;
  const blink = cycle > 110 ? 0.12 + 0.88 * Math.abs(cycle - 114) / 4 : 1;
  const shadow = 1 - (bob / size) * 2.2;
  return (
    <div style={{ width: size, height: size * 1.15, position: "relative" }}>
      <div
        style={{
          position: "absolute",
          inset: `-${size * 0.35}px`,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(125,251,216,${0.22 * glow}) 0%, transparent 62%)`,
        }}
      />
      <svg viewBox="0 0 48 54" width={size} height={size * 1.125} style={{ position: "relative", overflow: "visible" }}>
        <defs>
          <linearGradient id={`gb${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#f1fffb" />
            <stop offset="0.82" stopColor="#c6f7ec" />
            <stop offset="1" stopColor="#c9bcff" />
          </linearGradient>
          <radialGradient id={`gg${seed}`} cx="0.36" cy="0.2" r="0.4">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="24" cy="51" rx={11 * shadow} ry="1.8" fill="rgba(125,251,216,0.18)" />
        <g transform={`translate(0 ${bob / (size / 48)}) rotate(${sway} 24 26)`}>
          <path d={BODY} fill={`url(#gb${seed})`} />
          <path d={BODY} fill={`url(#gg${seed})`} />
          <g transform={`translate(0 14) scale(1 ${blink}) translate(0 -14)`}>
            <ellipse cx="20.8" cy="14" rx="1.9" ry="2.7" fill="#0b0a12" />
            <ellipse cx="27.2" cy="14" rx="1.9" ry="2.7" fill="#0b0a12" />
            {blink > 0.6 && (
              <>
                <circle cx="21.4" cy="12.9" r="0.65" fill="#fff" />
                <circle cx="27.8" cy="12.9" r="0.65" fill="#fff" />
              </>
            )}
          </g>
          <ellipse cx="24" cy="20.9" rx="1.3" ry="1.8" fill="#0b0a12" />
        </g>
      </svg>
    </div>
  );
}

export function LogoMark({ size = 34, color = C.fg }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill={color}>
      <path
        fillRule="evenodd"
        d={
          BODY +
          "M20.8 11.4a1.7 2.6 0 1 0 0 5.2a1.7 2.6 0 1 0 0-5.2Z" +
          "M27.2 11.4a1.7 2.6 0 1 0 0 5.2a1.7 2.6 0 1 0 0-5.2Z" +
          "M24 19.2a1.2 1.7 0 1 0 0 3.4a1.2 1.7 0 1 0 0-3.4Z"
        }
      />
    </svg>
  );
}

/* ---------------- Type ---------------- */

export function Eyebrow({ children, delay = 0, color = C.accent }: { children: ReactNode; delay?: number; color?: string }) {
  const p = useSpring(delay);
  const f = useCurrentFrame();
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        fontFamily: MONO,
        fontSize: 22,
        letterSpacing: "0.22em",
        textTransform: "uppercase",
        color: C.muted,
        opacity: p,
        transform: `translateY(${(1 - p) * 14}px)`,
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: 99,
          background: color,
          boxShadow: `0 0 14px ${color}`,
          opacity: 0.6 + 0.4 * Math.sin(f / 9),
        }}
      />
      {children}
    </div>
  );
}

const gradientText: CSSProperties = {
  background: "linear-gradient(180deg, #ffffff 10%, #bff8e9 62%, rgba(125,251,216,0.6))",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

/** Big lowercase headline with a breathing ghost-light dot, revealed word by word. */
export function Mega({ lines, size = 150, delay = 0, align = "left", dot = true }: { lines: string[]; size?: number; delay?: number; align?: "left" | "center"; dot?: boolean }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  let w = 0;
  return (
    <div
      style={{
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "-0.058em",
        lineHeight: 0.92,
        textAlign: align,
        filter: "drop-shadow(0 0 34px rgba(125,251,216,0.2))",
      }}
    >
      {lines.map((line, li) => (
        <div key={li} style={{ whiteSpace: "nowrap" }}>
          {line.split(" ").map((word, wi, arr) => {
            const p = spring({ frame: f - delay - w++ * 4, fps, config: { damping: 200 } });
            const last = dot && li === lines.length - 1 && wi === arr.length - 1;
            return (
              <span
                key={wi}
                style={{
                  display: "inline-block",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 0.45}em)`,
                  filter: `blur(${(1 - p) * 14}px)`,
                  marginRight: wi < arr.length - 1 ? "0.24em" : 0,
                }}
              >
                <span style={gradientText}>{word}</span>
                {last && (
                  <span
                    style={{
                      display: "inline-block",
                      width: "0.14em",
                      height: "0.14em",
                      marginLeft: "0.04em",
                      borderRadius: 99,
                      background: C.accent,
                      boxShadow: `0 0 0.12em ${C.accent}, 0 0 0.5em rgba(125,251,216,0.55)`,
                      opacity: 0.7 + 0.3 * Math.sin(f / 8),
                    }}
                  />
                )}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function Lead({ children, delay = 0, size = 36, max = 1100, align = "left" }: { children: ReactNode; delay?: number; size?: number; max?: number; align?: "left" | "center" }) {
  return (
    <Rise delay={delay}>
      <p style={{ fontFamily: SANS, fontSize: size, lineHeight: 1.4, color: C.muted, maxWidth: max, margin: 0, textAlign: align }}>{children}</p>
    </Rise>
  );
}

/** Lower-third caption used over footage. */
export function Caption({ kicker, title, body, delay = 8 }: { kicker?: string; title: string; body?: string; delay?: number }) {
  return (
    <div style={{ position: "absolute", left: 290, right: 290, bottom: 78 }}>
      {kicker && <Eyebrow delay={delay}>{kicker}</Eyebrow>}
      <Rise delay={delay + 5}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 58, letterSpacing: "-0.03em", color: C.fg, marginTop: 16, textShadow: "0 4px 30px rgba(0,0,0,0.9)" }}>
          {title}
        </div>
      </Rise>
      {body && (
        <Rise delay={delay + 11}>
          <div style={{ fontFamily: SANS, fontSize: 30, lineHeight: 1.4, color: C.muted, marginTop: 12, textShadow: "0 2px 20px rgba(0,0,0,0.95)" }}>{body}</div>
        </Rise>
      )}
    </div>
  );
}

export function Chip({ children, tone = "accent", style }: { children: ReactNode; tone?: "accent" | "red" | "amber" | "plain"; style?: CSSProperties }) {
  const map = {
    accent: [C.accent, C.accentSoft, C.accentLine],
    red: [C.red, C.redSoft, "rgba(255,122,122,0.4)"],
    amber: [C.amber, C.amberSoft, "rgba(245,196,107,0.4)"],
    plain: [C.fg, "rgba(232,251,246,0.05)", C.line],
  }[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 18px",
        borderRadius: 999,
        fontFamily: MONO,
        fontSize: 22,
        color: map[0],
        background: map[1],
        border: `1px solid ${map[2]}`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export function Panel({ children, style, glow = false }: { children: ReactNode; style?: CSSProperties; glow?: boolean }) {
  return (
    <div
      style={{
        background: C.panel,
        border: `1px solid ${glow ? C.accentLine : C.line}`,
        borderRadius: 28,
        boxShadow: glow
          ? "0 0 0 1px rgba(125,251,216,0.08), 0 30px 90px rgba(0,0,0,0.6), 0 0 80px rgba(125,251,216,0.12)"
          : "0 30px 90px rgba(0,0,0,0.6)",
        backdropFilter: "blur(18px)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Check({ size = 30, color = C.accent }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" stroke={color} strokeOpacity="0.5" strokeWidth="1.5" />
      <path d="M7 12.5l3.2 3.2L17 9" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Warn({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 3l10 18H2L12 3z" stroke={C.amber} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 10v5M12 18v.5" stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Counts a number up from 0 between two frames. */
export function useCount(to: number, start: number, len: number) {
  const f = useCurrentFrame();
  return interpolate(f, [start, start + len], [0, to], { ...clamp, easing: Easing.out(Easing.cubic) });
}

export function typed(text: string, start: number, frame: number, cps = 1.4) {
  return text.slice(0, Math.max(0, Math.floor((frame - start) * cps)));
}

/* ---------------- Footage ---------------- */

export const SHOTS = ["hero", "inspector", "app-answer", "app-token", "receipts", "token"] as const;

/** Decoded captures, filled once at startup by index.ts. */
export const shotImages = new Map<string, HTMLImageElement>();

function ShotCanvas({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const img = shotImages.get(src);
    const ctx = ref.current?.getContext("2d");
    if (img && ctx) ctx.drawImage(img, 0, 0, 1920, 1080);
  }, [src]);
  return <canvas ref={ref} width={1920} height={1080} style={{ display: "block" }} />;
}

type Key = { at: number; cx: number; cy: number; z: number };
const ShotScale = createContext(1);

/**
 * A captured page in a glass window, with a frame-driven camera.
 * `keys` move the camera in screenshot pixel coordinates (1920×1080).
 */
export function Shot({
  src,
  keys,
  width = 1560,
  height = 878,
  delay = 0,
  label,
  children,
  style,
}: {
  src: string;
  keys: Key[];
  width?: number;
  height?: number;
  delay?: number;
  label?: string;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const f = useCurrentFrame();
  const enter = useSpring(delay);
  const at = keys.map((k) => k.at);
  const pick = (k: "cx" | "cy" | "z") =>
    keys.length === 1 ? keys[0][k] : interpolate(f, at, keys.map((x) => x[k]), { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const bar = label ? 44 : 0;
  const viewH = height - bar;
  const s = (width / 1920) * pick("z");
  const tx = Math.min(0, Math.max(width - 1920 * s, width / 2 - pick("cx") * s));
  const ty = Math.min(0, Math.max(viewH - 1080 * s, viewH / 2 - pick("cy") * s));
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 22,
        overflow: "hidden",
        border: `1px solid ${C.accentLine}`,
        background: "#040607",
        boxShadow: "0 40px 120px rgba(0,0,0,0.75), 0 0 90px rgba(125,251,216,0.14)",
        opacity: enter,
        transform: `translateY(${(1 - enter) * 60}px) scale(${0.94 + enter * 0.06})`,
        ...style,
      }}
    >
      {label && (
        <div style={{ height: bar, display: "flex", alignItems: "center", gap: 9, padding: "0 18px", borderBottom: `1px solid ${C.line}`, background: "rgba(10,16,18,0.95)" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 11, height: 11, borderRadius: 9, background: "rgba(232,251,246,0.18)" }} />
          ))}
          <span style={{ marginLeft: 16, fontFamily: MONO, fontSize: 17, color: C.faint }}>{label}</span>
        </div>
      )}
      <div style={{ position: "relative", width, height: viewH, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
          <ShotCanvas src={src} />
          <ShotScale.Provider value={s}>{children}</ShotScale.Provider>
        </div>
      </div>
    </div>
  );
}

/** A glowing box drawn in screenshot coordinates inside a <Shot>. */
export function Mark({ x, y, w, h, at, label }: { x: number; y: number; w: number; h: number; at: number; label?: string }) {
  const s = useContext(ShotScale);
  const p = useSpring(at);
  const f = useCurrentFrame();
  if (f < at) return null;
  const pad = 8 / s;
  return (
    <div
      style={{
        position: "absolute",
        left: x - pad,
        top: y - pad,
        width: w + pad * 2,
        height: h + pad * 2,
        borderRadius: 14 / s,
        border: `${2.5 / s}px solid ${C.accent}`,
        boxShadow: `0 0 ${30 / s}px rgba(125,251,216,0.55), inset 0 0 ${24 / s}px rgba(125,251,216,0.18)`,
        opacity: p,
        transform: `scale(${1.06 - p * 0.06})`,
      }}
    >
      {label && (
        <div
          style={{
            position: "absolute",
            left: -2.5 / s,
            top: -46 / s,
            padding: `${6 / s}px ${14 / s}px`,
            borderRadius: 10 / s,
            background: C.accent,
            color: "#03110d",
            fontFamily: MONO,
            fontWeight: 600,
            fontSize: 19 / s,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}

/* ---------------- Frame chrome ---------------- */

export function Chrome({ chapter }: { chapter?: string }) {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const o = interpolate(f, [10, 30, durationInFrames - 40, durationInFrames - 20], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: o }}>
      <div style={{ position: "absolute", left: 64, top: 52, display: "flex", alignItems: "center", gap: 14 }}>
        <LogoMark size={36} />
        <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "-0.03em", color: C.fg }}>elvarq</span>
      </div>
      {chapter && (
        <div style={{ position: "absolute", right: 64, top: 60, fontFamily: MONO, fontSize: 19, letterSpacing: "0.2em", textTransform: "uppercase", color: C.faint }}>
          {chapter}
        </div>
      )}
      <div style={{ position: "absolute", left: 64, right: 64, bottom: 40, height: 2, background: C.line, borderRadius: 2 }}>
        <div style={{ width: `${(f / durationInFrames) * 100}%`, height: "100%", background: C.accent, boxShadow: `0 0 12px ${C.accent}`, borderRadius: 2 }} />
      </div>
    </AbsoluteFill>
  );
}

/* ---------------- Sequencing ---------------- */

export type Scene = { d: number; el: ReactNode };

export const totalFrames = (scenes: Scene[]) => scenes.reduce((a, s) => a + s.d, 0) - TRANSITION * (scenes.length - 1);

export function Video({ scenes, chapter }: { scenes: Scene[]; chapter?: string }) {
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Backdrop />
      <TransitionSeries>
        {scenes.flatMap((s, i) => {
          const seq = (
            <TransitionSeries.Sequence key={`s${i}`} durationInFrames={s.d}>
              {s.el}
            </TransitionSeries.Sequence>
          );
          return i === 0
            ? [seq]
            : [<TransitionSeries.Transition key={`t${i}`} presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />, seq];
        })}
      </TransitionSeries>
      <Chrome chapter={chapter} />
      <Music />
    </AbsoluteFill>
  );
}

export const Center = ({ children, gap = 34, style }: { children: ReactNode; gap?: number; style?: CSSProperties }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap, ...style }}>{children}</AbsoluteFill>
);

/** Title card that opens each explainer. */
export function TitleCard({ eyebrow, lines, sub, size = 170 }: { eyebrow: string; lines: string[]; sub: string; size?: number }) {
  return (
    <AbsoluteFill style={{ padding: "0 150px", justifyContent: "center" }}>
      <Eyebrow delay={4}>{eyebrow}</Eyebrow>
      <div style={{ height: 34 }} />
      <Mega lines={lines} size={size} delay={10} />
      <div style={{ height: 40 }} />
      <Lead delay={30} size={40}>
        {sub}
      </Lead>
      <div style={{ position: "absolute", right: 170, top: 300 }}>
        <Rise delay={18} y={60}>
          <Ghost size={300} />
        </Rise>
      </div>
    </AbsoluteFill>
  );
}

/** End card shared by every video. */
export function EndCard({ line = "ask anything, unseen." }: { line?: string }) {
  const words = line.replace(/\.$/, "").split(", ");
  return (
    <Center gap={30}>
      <Rise delay={2} y={50}>
        <Ghost size={210} />
      </Rise>
      <Mega lines={words.map((w, i) => (i < words.length - 1 ? `${w},` : w))} size={120} delay={12} align="center" />
      <Rise delay={34}>
        <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 10 }}>
          <Chip>Hyperliquid</Chip>
          <Chip>Elysium · chain 99901</Chip>
          <Chip tone="plain">0 prompts stored</Chip>
        </div>
      </Rise>
      {SITE && (
        <Rise delay={44}>
          <div style={{ fontFamily: MONO, fontSize: 30, color: C.accent, marginTop: 8 }}>{SITE}</div>
        </Rise>
      )}
    </Center>
  );
}

import type { CSSProperties } from "react";

const LIGHTS = [
  { x: 8, s: 3, d: 16, delay: 0 },
  { x: 21, s: 5, d: 22, delay: 6 },
  { x: 37, s: 3, d: 18, delay: 11 },
  { x: 52, s: 4, d: 25, delay: 3 },
  { x: 66, s: 3, d: 17, delay: 8 },
  { x: 79, s: 5, d: 21, delay: 14 },
  { x: 91, s: 3, d: 19, delay: 5 },
];

/** Drifting fog and a few ghost lights rising through it. Place inside a `relative` page wrapper. */
export function Atmosphere() {
  return (
    <div aria-hidden="true" className="atmo">
      <div className="atmo-fog" />
      <div className="atmo-fog second" />
      {LIGHTS.map((l) => (
        <span key={l.x} className="atmo-light" style={{ left: `${l.x}%`, "--s": `${l.s}px`, "--d": `${l.d}s`, "--delay": `-${l.delay}s` } as CSSProperties} />
      ))}
      <div className="atmo-fade" />
    </div>
  );
}

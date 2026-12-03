import { useId } from "react";

const BODY =
  "M24 4C29.4 4 32 8.4 32 14V19.6C34.8 19.7 38 19.5 39.8 20.8C41.6 22.1 40.9 24.9 38.8 25.2C36.8 25.5 34.8 26.3 33.2 27.4C33.6 31.2 34.2 35.2 35.3 38.6" +
  "C35.9 40.4 34.6 42 33 41.3C31.4 40.6 30.2 42.8 28.3 42.7C26.4 42.6 25.7 40.6 24 40.8C22.3 40.6 21.6 42.6 19.7 42.7C17.8 42.8 16.6 40.6 15 41.3" +
  "C13.4 42 12.1 40.4 12.7 38.6C13.8 35.2 14.4 31.2 14.8 27.4C13.2 26.3 11.2 25.5 9.2 25.2C7.1 24.9 6.4 22.1 8.2 20.8C10 19.5 13.2 19.7 16 19.6V14C16 8.4 18.6 4 24 4Z";

/**
 * The Elvarq mascot: a soft glossy ghost that floats and blinks. Its eyes always look straight ahead.
 * `thinking` makes it bob faster.
 */
export function Ghost({ size = 64, thinking = false, className = "" }: { size?: number; thinking?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={`ghost ${thinking ? "is-thinking" : ""} ${className}`} style={{ width: size, height: size * 1.12 }} aria-hidden="true">
      <svg viewBox="0 0 48 54" className="ghost-body">
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#f1fffb" />
            <stop offset="0.82" stopColor="#c6f7ec" />
            <stop offset="1" stopColor="#c9bcff" />
          </linearGradient>
          <radialGradient id={`${id}g`} cx="0.36" cy="0.2" r="0.4">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className="ghost-shadow" cx="24" cy="51" rx="11" ry="1.8" />
        <g className="ghost-float">
          <path d={BODY} fill={`url(#${id}b)`} />
          <path d={BODY} fill={`url(#${id}g)`} />
          <g className="ghost-face">
            <g className="ghost-eyes">
              <ellipse cx="20.8" cy="14" rx="1.9" ry="2.7" fill="#0b0a12" />
              <ellipse cx="27.2" cy="14" rx="1.9" ry="2.7" fill="#0b0a12" />
              <circle cx="21.4" cy="12.9" r="0.65" fill="#fff" />
              <circle cx="27.8" cy="12.9" r="0.65" fill="#fff" />
            </g>
            <ellipse cx="24" cy="20.9" rx="1.3" ry="1.8" fill="#0b0a12" />
          </g>
        </g>
      </svg>
    </span>
  );
}

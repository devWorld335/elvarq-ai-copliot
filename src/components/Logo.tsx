import { Link } from "react-router-dom";
import { BRAND } from "../lib/brand";

/** Elvarq ghost: a sheet ghost with little arms, a wavy hem, and eyes and an "o" mouth cut out. Takes the surrounding text colour. */
const GHOST_PATH =
  "M24 4C29.4 4 32 8.4 32 14V19.6C34.8 19.7 38 19.5 39.8 20.8C41.6 22.1 40.9 24.9 38.8 25.2C36.8 25.5 34.8 26.3 33.2 27.4C33.6 31.2 34.2 35.2 35.3 38.6" +
  "C35.9 40.4 34.6 42 33 41.3C31.4 40.6 30.2 42.8 28.3 42.7C26.4 42.6 25.7 40.6 24 40.8C22.3 40.6 21.6 42.6 19.7 42.7C17.8 42.8 16.6 40.6 15 41.3" +
  "C13.4 42 12.1 40.4 12.7 38.6C13.8 35.2 14.4 31.2 14.8 27.4C13.2 26.3 11.2 25.5 9.2 25.2C7.1 24.9 6.4 22.1 8.2 20.8C10 19.5 13.2 19.7 16 19.6V14C16 8.4 18.6 4 24 4Z" +
  "M20.8 11.4a1.7 2.6 0 1 0 0 5.2a1.7 2.6 0 1 0 0-5.2Z" +
  "M27.2 11.4a1.7 2.6 0 1 0 0 5.2a1.7 2.6 0 1 0 0-5.2Z" +
  "M24 19.2a1.2 1.7 0 1 0 0 3.4a1.2 1.7 0 1 0 0-3.4Z";

export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" className={className} aria-hidden="true">
      <path d={GHOST_PATH} fillRule="evenodd" />
    </svg>
  );
}

export function Logo({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-md" aria-label={`${BRAND.name} home`}>
      <LogoMark className="size-7 text-fg drop-shadow-[0_0_8px_rgba(125,251,216,0.5)]" />
      <span className="text-[15px] font-semibold tracking-[-0.01em]">{BRAND.name}</span>
    </Link>
  );
}

import { Atmosphere } from "../components/Atmosphere";
import { Ghost } from "../components/Ghost";
import { ButtonLink } from "../components/ui";

export default function NotFound() {
  return (
    <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden px-5 text-center">
      <Atmosphere />
      <div className="relative z-10 flex flex-col items-center">
        <Ghost size={110} />
        <p className="mt-6 font-mono text-sm tracking-[0.2em] text-faint">404</p>
        <h1 className="mega ghost-text mt-3 text-[clamp(2.6rem,7vw,4.5rem)]">
          this page vanished<span className="dot" />
        </h1>
        <p className="mt-4 max-w-sm text-muted">It slipped away without a trace. Very on brand, but not what you were looking for.</p>
        <div className="mt-8 flex gap-3">
          <ButtonLink to="/" variant="secondary" className="!rounded-full px-5">
            Home
          </ButtonLink>
          <ButtonLink to="/app" variant="primary" className="!rounded-full px-5 shadow-[0_0_22px_-4px_rgba(125,251,216,0.7)]">
            Open app
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { Check, Copy } from "lucide-react";
import { pct } from "../lib/format";

type Variant = "primary" | "secondary" | "ghost" | "light" | "outline";
type Size = "sm" | "md" | "lg";

function buttonClass(variant: Variant = "secondary", size: Size = "md", extra = "") {
  const base =
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";
  const sizes: Record<Size, string> = {
    sm: "h-7 px-2.5 text-xs",
    md: "h-9 px-3.5 text-sm",
    lg: "h-11 px-5 text-[15px]",
  };
  const variants: Record<Variant, string> = {
    primary: "bg-accent text-accent-fg hover:bg-accent-2",
    secondary: "border border-line-2 bg-panel-2 text-fg hover:border-faint hover:bg-panel-3",
    ghost: "text-muted hover:bg-panel-2 hover:text-fg",
    light: "bg-[#f2f3f5] text-[#0a0a0a] hover:bg-white",
    outline: "border border-white/20 text-fg hover:border-white/40 hover:bg-white/5",
  };
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`;
}

export function Button({
  variant,
  size,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className = "", ...props }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function IconButton({
  label,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-2 hover:text-fg ${className}`}
      {...props}
    />
  );
}

export type Tone = "neutral" | "accent" | "up" | "down" | "warn";

const BADGE_TONES: Record<Tone, string> = {
  neutral: "border-line-2 text-muted",
  accent: "border-accent/30 bg-accent/10 text-accent-2",
  up: "border-up/30 bg-up/10 text-up",
  down: "border-down/30 bg-down/10 text-down",
  warn: "border-warn/30 bg-warn/10 text-warn",
};

const DOT_TONES: Record<Tone, string> = {
  neutral: "bg-faint",
  accent: "bg-accent",
  up: "bg-up",
  down: "bg-down",
  warn: "bg-warn",
};

export function Badge({
  tone = "neutral",
  dot = false,
  className = "",
  title,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <span title={title} className={`inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs whitespace-nowrap ${BADGE_TONES[tone]} ${className}`}>
      {dot && <span className={`size-1.5 rounded-full ${DOT_TONES[tone]}`} />}
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line-2 bg-panel-2 px-1 font-mono text-[10px] text-muted">
      {children}
    </kbd>
  );
}

export function Stat({
  label,
  value,
  sub,
  className = "",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="label">{label}</div>
      <div className="num mt-1 font-mono text-[15px] tracking-tight">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Delta({ value, digits = 2, className = "" }: { value: number; digits?: number; className?: string }) {
  const color = value > 0 ? "text-up" : value < 0 ? "text-down" : "text-muted";
  return <span className={`num font-mono ${color} ${className}`}>{pct(value, digits)}</span>;
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        void navigator.clipboard?.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
      }}
      className="inline-flex size-6 items-center justify-center rounded text-faint transition-colors hover:bg-panel-3 hover:text-fg"
    >
      {copied ? <Check className="size-3.5 text-up" /> : <Copy className="size-3.5" />}
    </button>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.16em] text-muted uppercase">
      <span className="size-[5px] bg-up" />
      {children}
    </p>
  );
}

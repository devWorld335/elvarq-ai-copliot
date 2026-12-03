import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-medium text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-panel-3 px-1 py-0.5 font-mono text-[0.85em] text-fg">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function RichText({ text, streaming = false }: { text: string; streaming?: boolean }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-[14.5px] leading-[1.7] text-fg/90">
      {blocks.map((block, i) => {
        const last = i === blocks.length - 1;
        const lines = block.split("\n");
        const bullets = lines.filter((l) => l.startsWith("- "));
        if (bullets.length && bullets.length === lines.filter((l) => l.trim()).length) {
          return (
            <ul key={i} className={`space-y-1 ${last && streaming ? "caret" : ""}`}>
              {bullets.map((l, j) => (
                <li key={j} className="relative pl-4 before:absolute before:top-[0.72em] before:left-0 before:size-1 before:rounded-full before:bg-faint">
                  {inline(l.slice(2))}
                </li>
              ))}
            </ul>
          );
        }
        if (bullets.length) {
          return (
            <div key={i} className={last && streaming ? "caret" : ""}>
              {lines.map((l, j) =>
                l.startsWith("- ") ? (
                  <div key={j} className="relative mt-1 pl-4 before:absolute before:top-[0.72em] before:left-0 before:size-1 before:rounded-full before:bg-faint">
                    {inline(l.slice(2))}
                  </div>
                ) : (
                  <p key={j}>{inline(l)}</p>
                ),
              )}
            </div>
          );
        }
        return (
          <p key={i} className={last && streaming ? "caret" : ""}>
            {inline(block)}
          </p>
        );
      })}
    </div>
  );
}

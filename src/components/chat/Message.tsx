import { TriangleAlert, Wallet } from "lucide-react";
import { ReceiptRow } from "./ReceiptRow";
import { RichText } from "./RichText";
import { Ghost } from "../Ghost";
import { Button } from "../ui";
import { clock, usdFine } from "../../lib/format";
import { findModel } from "../../lib/models";
import type { AssistantMessage, UserMessage } from "../../lib/chat";

const FOLLOW_UPS = [
  { label: "Largest ETH positions", prompt: "/whales ETH" },
  { label: "BTC funding history", prompt: "/funding BTC" },
  { label: "HYPE market snapshot", prompt: "/market HYPE" },
];

export function UserBubble({ message }: { message: UserMessage }) {
  return (
    <div className="fade-in flex justify-end">
      <div className="max-w-[80%] rounded-[10px] rounded-br-sm border border-line bg-panel-2 px-3.5 py-2 text-[14px] leading-relaxed break-words">
        {message.text}
      </div>
    </div>
  );
}

export function AssistantBlock({
  message,
  onFollowUp,
  signedIn = false,
  onTopUp,
  onSignIn,
}: {
  message: AssistantMessage;
  onFollowUp?: (prompt: string) => void;
  signedIn?: boolean;
  onTopUp?: () => void;
  onSignIn?: () => void;
}) {
  const modelName = message.receipt?.modelName ?? findModel(message.modelId)?.name ?? message.modelId;
  const thinking = message.phase !== "done" && !message.text;
  return (
    <div className="fade-in flex gap-3">
      <Ghost size={26} thinking={message.phase !== "done"} className="mt-0.5" />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex items-center gap-2 text-[12px] text-faint">
          <span className="font-medium text-muted">{modelName || "Assistant"}</span>
          <span>·</span>
          <span className="num font-mono">{clock(message.createdAt)}</span>
        </div>

        {thinking && <div className="text-shimmer text-[13px]">Thinking…</div>}

        {message.text && <RichText text={message.text} streaming={message.phase === "streaming"} />}

        {message.error && (
          <div className="fade-in flex items-start gap-2 rounded-lg border border-warn/25 bg-warn/[0.06] px-3 py-2.5 text-[13px] text-warn">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <p>{message.error}</p>
              {message.errorStatus === 402 && (message.errorBalanceUsd != null || message.errorMaxCostUsd != null) && (
                <p className="num font-mono text-[12px] text-warn/80">
                  {message.errorBalanceUsd != null && <>Balance {usdFine(message.errorBalanceUsd)}</>}
                  {message.errorBalanceUsd != null && message.errorMaxCostUsd != null && " · "}
                  {message.errorMaxCostUsd != null && <>This answer could cost up to {usdFine(message.errorMaxCostUsd)}</>}
                </p>
              )}
              {message.errorStatus === 402 && onTopUp && (
                <Button size="sm" variant="light" onClick={onTopUp}>
                  Top up balance
                </Button>
              )}
              {message.errorStatus === 429 && !signedIn && onSignIn && (
                <Button size="sm" variant="light" onClick={onSignIn}>
                  <Wallet className="size-3.5" />
                  Sign in with wallet
                </Button>
              )}
            </div>
          </div>
        )}

        {message.receipt && (
          <>
            <ReceiptRow receipt={message.receipt} />
            {onFollowUp && (
              <div className="fade-in flex flex-wrap gap-2 pt-1">
                {FOLLOW_UPS.map((f) => (
                  <button
                    key={f.prompt}
                    type="button"
                    onClick={() => onFollowUp(f.prompt)}
                    className="h-7 rounded-full border border-line-2 px-3 text-[12.5px] text-muted transition-colors hover:border-faint hover:bg-panel-2 hover:text-fg"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
            <p className="text-[11px] text-faint">Read-only market data. Not financial advice.</p>
          </>
        )}
      </div>
    </div>
  );
}

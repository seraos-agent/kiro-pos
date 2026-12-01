"use client"

import { CheckCheck } from "lucide-react"
import { ChoiceChips } from "@/components/chat/choice-chips"
import { PumpkinWatermark } from "@/components/chat/pumpkin-watermark"
import { ProposalCard } from "@/components/chat/proposal-card"
import { RichText } from "@/components/chat/rich-text"
import { ResultCard } from "@/components/chat/result-card"
import { cn } from "@/lib/utils"
import { useChatStore } from "@/store/chat-store"
import { useUiStore } from "@/store/ui-store"
import type { ChatMessage } from "@/types/chat.types"

interface MessageBubbleProps {
  message: ChatMessage
}

/** "HH:MM" in 24h format, or null when the timestamp is not a valid date. */
function formatClock(createdAt: string): string | null {
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const proposal = useChatStore((s) =>
    message.proposalId ? s.proposals.find((p) => p.id === message.proposalId) : undefined
  )
  const isCashier = message.role === "cashier"
  const clock = formatClock(message.createdAt)
  const isDark = useUiStore((s) => s.theme === "dark")
  // In Dark mode a Kiro reply's Result Card lives inside the parchment bubble.
  const mergedCard = isDark && !isCashier ? message.resultCard : undefined
  const hasBubble = Boolean(message.text) || Boolean(mergedCard)
  // Pumpkin alone for normal replies; pumpkin plus two bats when a Result Card is merged in.
  const withBats = Boolean(mergedCard)

  const stamp = clock ? (
    <div
      className={cn(
        "flex shrink-0 items-center gap-1 text-[10px] leading-none tabular-nums",
        isCashier ? "text-primary-foreground/70" : "text-muted-foreground",
        "dark:text-[#6E4A32]"
      )}
    >
      <time dateTime={message.createdAt}>{clock}</time>
      {isCashier && (
        <CheckCheck className="size-3.5 text-primary-foreground/70 dark:text-accent" aria-hidden="true" />
      )}
    </div>
  ) : null

  return (
    <div className={cn("flex w-full items-start gap-2", isCashier ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "flex min-w-0 max-w-[85%] flex-col sm:max-w-[75%]",
          isCashier ? "items-end" : "items-start"
        )}
      >
        {hasBubble && (
          <div
            className={cn(
              "rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm",
              isCashier
                ? "parchment-bubble-user rounded-br-sm bg-primary text-primary-foreground"
                : "parchment-bubble-kiro relative rounded-bl-sm border border-border bg-card text-card-foreground"
            )}
          >
            {!isCashier && <PumpkinWatermark withBats={withBats} />}
            <div className="relative">
            {mergedCard ? (
              <>
                {message.text && (
                  <p className="wrap-break-word whitespace-pre-wrap dark:font-spooky dark:text-base dark:tracking-wide">
                    {isCashier ? message.text : <RichText text={message.text} />}
                  </p>
                )}
                <ResultCard data={mergedCard} variant="parchment" omitLine={message.text} />
                {stamp && <div className="mt-1 flex justify-end">{stamp}</div>}
              </>
            ) : (
              <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-0.5">
                <p className="min-w-0 wrap-break-word whitespace-pre-wrap dark:font-spooky dark:text-base dark:tracking-wide">
                  {isCashier ? message.text : <RichText text={message.text} />}
                </p>
                {stamp && <div className="ml-auto">{stamp}</div>}
              </div>
            )}
            </div>
          </div>
        )}
        {!isCashier && (
          <div className="w-full min-w-0">
            {message.resultCard && !mergedCard && <ResultCard data={message.resultCard} />}
            {message.choicePrompt && (
              <ChoiceChips messageId={message.id} prompt={message.choicePrompt} />
            )}
            {proposal && (
              <div className="mt-2">
                <ProposalCard proposal={proposal} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
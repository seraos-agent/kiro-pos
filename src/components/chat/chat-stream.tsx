"use client"

import { useEffect, useRef } from "react"
import { KiroMascot } from "@/components/layout/kiro-mascot"
import { MessageBubble } from "@/components/chat/message-bubble"
import { ExampleChips } from "@/components/chat/example-chips"
import { ThinkingIndicator } from "@/components/chat/thinking-indicator"
import { CHAT_LABELS } from "@/lib/chat/chat-labels.utils"
import { useChatHydration } from "@/lib/hooks/use-chat-hydration"
import { cn } from "@/lib/utils"
import { useChatStore } from "@/store/chat-store"

/**
 * Burn stagger per bubble, newest first. Capped at 160ms so 160 + 720ms fits the
 * 880ms clear timer. Literal classes so Tailwind emits them; the delay feeds the
 * unlayered `.parchment-burning` rule through the --burn-delay variable.
 */
const BURN_DELAY_CLASSES: readonly string[] = [
  "[--burn-delay:0ms] [animation-delay:0ms]",
  "[--burn-delay:40ms] [animation-delay:40ms]",
  "[--burn-delay:80ms] [animation-delay:80ms]",
  "[--burn-delay:120ms] [animation-delay:120ms]",
  "[--burn-delay:160ms] [animation-delay:160ms]",
]

/** Small embers floating up from each burning bubble. */
const BUBBLE_EMBERS: readonly string[] = [
  "left-[18%] [--ember-x:-10px] [--ember-y:-60px]",
  "left-[42%] [--ember-x:6px] [--ember-y:-75px]",
  "left-[66%] [--ember-x:-4px] [--ember-y:-55px]",
  "left-[86%] [--ember-x:12px] [--ember-y:-70px]",
]

/**
 * Scrollable message list with empty state and thinking indicator.
 * Shared by ChatView and QuickChatDrawer. Renders nothing history-dependent until hydrated.
 */
interface ChatStreamProps {
  /** "page" is the full Kiro Chat view; "drawer" is the Ask Kiro side panel. */
  variant?: "page" | "drawer"
}

export function ChatStream({ variant = "page" }: ChatStreamProps = {}) {
  const hasHydrated = useChatHydration()
  const messages = useChatStore((s) => s.messages)
  const processing = useChatStore((s) => s.processing)
  const isBurning = useChatStore((s) => s.isBurning)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, processing, hasHydrated])

  const isEmpty = hasHydrated && messages.length === 0

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 px-4 pb-28 pt-6">
        {isEmpty && variant === "page" && (
          <div className="mb-auto flex flex-col items-center gap-2 pt-2 text-center sm:pt-6">
            <h2 className="text-3xl font-bold tracking-tight text-foreground dark:font-halloween dark:text-5xl dark:font-normal dark:tracking-wide dark:[text-shadow:0_0_22px_rgba(124,92,255,0.65),0_2px_12px_rgba(8,5,20,0.75)] dark:sm:text-6xl">
              {CHAT_LABELS.emptyStateTitle}
            </h2>
            <p className="text-sm text-muted-foreground dark:font-halloween dark:text-lg dark:tracking-wider dark:text-foreground/90 dark:[text-shadow:0_1px_8px_rgba(8,5,20,0.85)] dark:sm:text-xl">
              {CHAT_LABELS.emptyStateHint}
            </p>
          </div>
        )}
        {isEmpty && variant === "drawer" && (
          <div className="my-auto flex flex-col items-center gap-4 py-10 text-center">
            <div className="flex size-20 items-center justify-center rounded-3xl bg-accent/10 ring-1 ring-accent/20 dark:bg-surface/60 dark:shadow-[0_0_28px_rgba(124,92,255,0.35)] dark:backdrop-blur-md">
              <KiroMascot className="h-auto w-16" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {CHAT_LABELS.emptyStateTitle}
              </h2>
              <p className="text-sm text-muted-foreground">{CHAT_LABELS.emptyStateHint}</p>
            </div>
            <ExampleChips />
          </div>
        )}
        {hasHydrated &&
          messages.map((message, index) => {
            if (!isBurning) return <MessageBubble key={message.id} message={message} />
            // Fire spreads from the newest (bottom) bubble upward.
            const fromBottom = messages.length - 1 - index
            const delayClass = BURN_DELAY_CLASSES[Math.min(fromBottom, BURN_DELAY_CLASSES.length - 1)]
            return (
              <div key={message.id} className="relative">
                <div className={cn("parchment-burning", delayClass)}>
                  <MessageBubble message={message} />
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute bottom-1 hidden h-0 w-3/5 dark:block",
                    message.role === "cashier" ? "right-0" : "left-0"
                  )}
                >
                  {BUBBLE_EMBERS.map((ember) => (
                    <span
                      key={ember}
                      className={cn(
                        "absolute bottom-0 size-1.5 rounded-full bg-[#FFB020] opacity-0 shadow-[0_0_6px_2px_rgba(255,120,20,0.9)] animate-[ember-rise_0.7s_ease-out_forwards]",
                        delayClass,
                        ember
                      )}
                    />
                  ))}
                </span>
              </div>
            )
          })}
        {hasHydrated && processing && <ThinkingIndicator />}
      </div>
    </div>
  )
}

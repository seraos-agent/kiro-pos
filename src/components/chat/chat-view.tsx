"use client"

import { ChatInput } from "@/components/chat/chat-input"
import { ChatStream } from "@/components/chat/chat-stream"
import { CHAT_LABELS } from "@/lib/chat/chat-labels.utils"
import { cn } from "@/lib/utils"
import { useChatStore } from "@/store/chat-store"

export function ChatView() {
  const hasMessages = useChatStore((s) => s.hasHydrated && s.messages.length > 0)

  return (
    <div className="relative isolate flex h-full min-h-0 flex-col bg-background">
      {/* Kiroween wallpaper: Dark mode only. Light mode stays clean. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 hidden bg-[url('/kiroween-bg.jpg')] bg-cover bg-center dark:block"
      />
      {/* Empty chat: barely-there tint so the wallpaper stays bright. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 hidden bg-linear-to-b from-background/15 via-transparent to-background/25 transition-all duration-300 dark:block",
          hasMessages ? "opacity-0" : "opacity-100"
        )}
      />
      {/* With messages: soft dim so bubbles and Proposal Cards stay readable. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 hidden bg-background/65 backdrop-blur-[2px] transition-all duration-300 dark:block",
          hasMessages ? "opacity-100" : "opacity-0"
        )}
      />
      <h1 className="sr-only">{CHAT_LABELS.title}</h1>

      <ChatStream />

      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-background via-background/90 to-transparent px-4 pb-4 pt-8",
          hasMessages
            ? "dark:from-background/70 dark:via-background/30"
            : "dark:from-transparent dark:via-transparent"
        )}
      >
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          <ChatInput />
        </div>
      </div>
    </div>
  )
}

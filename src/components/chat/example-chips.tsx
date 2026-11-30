"use client"

import { Sparkles } from "lucide-react"
import { CHAT_LABELS, getExampleCommands } from "@/lib/chat/chat-labels.utils"
import { cn } from "@/lib/utils"
import { useChatStore } from "@/store/chat-store"
import { useUiStore } from "@/store/ui-store"

export function ExampleChips() {
  const submitMessage = useChatStore((s) => s.submitMessage)
  const preset = useUiStore((s) => s.preset)

  return (
    <div
      role="group"
      aria-label={CHAT_LABELS.examplesAriaLabel}
      className="flex max-w-lg flex-wrap justify-center gap-2"
    >
      {getExampleCommands(preset).map((command) => (
        <button
          key={command}
          type="button"
          onClick={() => submitMessage(command)}
          className={cn(
            "flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors",
            "dark:border-accent/25 dark:bg-surface/60 dark:backdrop-blur-md",
            "hover:border-accent/50 hover:bg-accent/10 hover:text-accent",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          )}
        >
          <Sparkles className="size-3 text-accent" aria-hidden="true" />
          {command}
        </button>
      ))}
    </div>
  )
}

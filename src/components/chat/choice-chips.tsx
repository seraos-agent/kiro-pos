"use client"

import { CHAT_LABELS } from "@/lib/chat/chat-labels.utils"
import { cn } from "@/lib/utils"
import { useChatStore } from "@/store/chat-store"
import type { ChoicePrompt } from "@/types/chat.types"

const MAX_CHOICES = 5

interface ChoiceChipsProps {
  messageId: string
  prompt: ChoicePrompt
}

export function ChoiceChips({ messageId, prompt }: ChoiceChipsProps) {
  const selectChoice = useChatStore((s) => s.selectChoice)

  return (
    <div
      role="group"
      aria-label={CHAT_LABELS.choiceAriaLabel}
      className="mt-2 flex flex-wrap gap-2"
    >
      {prompt.options.slice(0, MAX_CHOICES).map((option) => (
        <button
          key={option.id}
          type="button"
          disabled={prompt.resolved}
          onClick={() => selectChoice(messageId, option.id)}
          className={cn(
            "rounded-full border border-border bg-surface-alt px-3 py-1.5 text-xs font-medium text-foreground transition-colors",
            "hover:border-accent hover:text-accent",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

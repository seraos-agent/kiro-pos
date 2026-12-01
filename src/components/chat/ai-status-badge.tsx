"use client"

import { AI_LABELS } from "@/lib/chat/chat-labels.utils"
import { formatAiBadgeLabel } from "@/lib/chat/ai-status.utils"
import { useAiStatus } from "@/lib/hooks/use-ai-status"
import { cn } from "@/lib/utils"

interface AiStatusBadgeProps {
  className?: string
}

/** Small pill showing which engine answers in chat: the AI model or the local engine. */
export function AiStatusBadge({ className }: AiStatusBadgeProps) {
  const status = useAiStatus()
  if (!status) return null
  const label = formatAiBadgeLabel(status)

  return (
    <span
      title={AI_LABELS.badgeAriaLabel(label)}
      aria-label={AI_LABELS.badgeAriaLabel(label)}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-alt px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", status.aiEnabled ? "bg-accent" : "bg-muted-foreground/50")}
      />
      {label}
    </span>
  )
}

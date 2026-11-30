import { CHAT_LABELS } from "@/lib/chat/chat-labels.utils"

export function ThinkingIndicator() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex w-full justify-start"
    >
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 text-muted-foreground shadow-sm">
        <span aria-hidden="true" className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" />
          <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse motion-safe:[animation-delay:150ms]" />
          <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse motion-safe:[animation-delay:300ms]" />
        </span>
        <span className="sr-only">{CHAT_LABELS.thinking}</span>
      </div>
    </div>
  )
}

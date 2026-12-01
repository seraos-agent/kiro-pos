"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { Trash2, X } from "lucide-react"
import { AiStatusBadge } from "@/components/chat/ai-status-badge"
import { ChatInput } from "@/components/chat/chat-input"
import { KiroGhostIcon } from "@/components/chat/kiro-ghost-icon"
import { PumpkinClearButton } from "@/components/chat/pumpkin-clear-button"
import { ChatStream } from "@/components/chat/chat-stream"
import { Button } from "@/components/ui/button"
import { CHAT_LABELS } from "@/lib/chat/chat-labels.utils"
import { useChatHydration } from "@/lib/hooks/use-chat-hydration"
import { useChatStore } from "@/store/chat-store"

interface QuickChatDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Right-hand slide-over hosting the shared chat stream and input.
 * Non-modal with no overlay, so the POS cart stays visible and interactive
 * while the cashier chats. Escape and the close button dismiss it; history is kept.
 */
export function QuickChatDrawer({ open, onOpenChange }: QuickChatDrawerProps) {
  const hasHydrated = useChatHydration()
  const clearChat = useChatStore((s) => s.clearChat)
  const burnAndClearChat = useChatStore((s) => s.burnAndClearChat)
  const isBurning = useChatStore((s) => s.isBurning)
  const hasMessages = useChatStore((s) => s.messages.length > 0)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Portal>
        <Dialog.Content
          // Clicking the POS (cart, products) must not dismiss the drawer.
          onInteractOutside={(event) => event.preventDefault()}
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-surface shadow-2xl focus:outline-none md:w-105"
          aria-describedby={undefined}
        >
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
                <KiroGhostIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Dialog.Title className="text-base font-semibold leading-tight text-foreground">
                    {CHAT_LABELS.drawerTitle}
                  </Dialog.Title>
                  <AiStatusBadge />
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {CHAT_LABELS.drawerDescription}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {hasHydrated && hasMessages && (
                <>
                  {/* Light mode: plain trash button, clears instantly. */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearChat}
                    aria-label={CHAT_LABELS.clearChatAriaLabel}
                    className="dark:hidden"
                  >
                    <Trash2 />
                    {CHAT_LABELS.clearChat}
                  </Button>
                  {/* Dark mode: the pumpkin burns the chat away. */}
                  <PumpkinClearButton
                    onClick={burnAndClearChat}
                    burning={isBurning}
                    title={CHAT_LABELS.clearChat}
                    ariaLabel={CHAT_LABELS.clearChatAriaLabel}
                    className="hidden dark:inline-flex"
                  />
                </>
              )}
              <Dialog.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={CHAT_LABELS.closeDrawer}
                >
                  <X />
                </Button>
              </Dialog.Close>
            </div>
          </header>

          <div className="relative flex min-h-0 flex-1 flex-col">
            <ChatStream variant="drawer" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-surface via-surface/90 to-transparent px-4 pb-4 pt-8">
              <div className="pointer-events-auto">
                <ChatInput showClearButton={false} />
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

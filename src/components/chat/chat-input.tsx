"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { SendHorizontal, Sparkles, Trash2 } from "lucide-react"
import { BatSendButton, type BatSendHandle } from "@/components/chat/bat-send-button"
import { CandleIcon } from "@/components/chat/candle-icon"
import { KiroGhostIcon } from "@/components/chat/kiro-ghost-icon"
import { PumpkinClearButton } from "@/components/chat/pumpkin-clear-button"
import { Button } from "@/components/ui/button"
import {
  CHAT_LABELS,
  INPUT_PLACEHOLDER_BY_PRESET,
  getExampleCommands,
} from "@/lib/chat/chat-labels.utils"
import { useUiStore } from "@/store/ui-store"
import { useChatStore } from "@/store/chat-store"

interface ChatInputProps {
  /** Hide the clear-chat button when the host already provides one (e.g. the drawer header). */
  showClearButton?: boolean
}

export function ChatInput({ showClearButton = true }: ChatInputProps = {}) {
  const submitMessage = useChatStore((state) => state.submitMessage)
  const clearChat = useChatStore((state) => state.clearChat)
  const burnAndClearChat = useChatStore((state) => state.burnAndClearChat)
  const isBurning = useChatStore((state) => state.isBurning)
  const hasMessages = useChatStore((state) => state.hasHydrated && state.messages.length > 0)
  const preset = useUiStore((state) => state.preset)
  const [value, setValue] = useState("")
  const [examplesOpen, setExamplesOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const batRef = useRef<BatSendHandle>(null)
  const canSend = value.trim().length > 0

  // Close the examples popover on outside click or Escape.
  useEffect(() => {
    if (!examplesOpen) return
    const handlePointerDown = (event: MouseEvent): void => {
      if (!containerRef.current?.contains(event.target as Node)) setExamplesOpen(false)
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") setExamplesOpen(false)
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [examplesOpen])

  // The message is sent immediately; the bat flight runs alongside it as decoration.
  const submit = (): void => {
    // While the chat burns, keep the typed text instead of silently dropping it.
    if (!canSend || isBurning) return
    submitMessage(value)
    setValue("")
    batRef.current?.launch()
  }

  const pickExample = (command: string): void => {
    setExamplesOpen(false)
    if (isBurning) return
    submitMessage(command)
    batRef.current?.launch()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== "Enter" || event.shiftKey) return
    // Enter that confirms an IME candidate must not submit (keyCode 229 covers Safari).
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }

  return (
    <div ref={containerRef} className="relative">
      {examplesOpen && (
        <div
          role="menu"
          aria-label={CHAT_LABELS.examplesAriaLabel}
          // Dark mode: a parchment scroll like Kiro's reply bubble (.parchment-bubble-kiro overrides
          // the background, border, radius, padding, and shadow). Light mode keeps the clean card.
          className="parchment-bubble-kiro absolute bottom-full left-0 z-20 mb-2 flex w-full max-w-sm flex-col gap-0.5 rounded-2xl border border-border bg-popover p-1.5 shadow-xl"
        >
          {getExampleCommands(preset).map((command) => (
            <button
              key={command}
              type="button"
              role="menuitem"
              onClick={() => pickExample(command)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:rounded-lg dark:font-spooky dark:text-base dark:tracking-wide dark:text-[#2A1810] dark:hover:bg-[#8B5E3C]/15 dark:hover:text-[#4C2A85] dark:focus-visible:ring-[#8B5E3C]/50"
            >
              <Sparkles className="size-3.5 shrink-0 text-accent dark:hidden" aria-hidden="true" />
              <CandleIcon still className="hidden h-5 w-auto shrink-0 dark:block" />
              {command}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2 parchment-input rounded-3xl border border-border bg-card p-2 shadow-lg">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setExamplesOpen((open) => !open)}
          aria-label={CHAT_LABELS.examplesButtonAriaLabel}
          aria-haspopup="menu"
          aria-expanded={examplesOpen}
          className="shrink-0 rounded-full text-accent hover:text-accent dark:h-12 dark:w-9 dark:rounded-xl dark:text-[#4C2A85] dark:hover:bg-[#2A1810]/10 dark:hover:text-[#4C2A85]"
        >
          {/* Light mode keeps the Kiro ghost; Dark mode shows a living candle. */}
          <KiroGhostIcon className="size-5! dark:hidden" />
          <CandleIcon className="hidden h-11! w-auto! dark:block" />
        </Button>
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          // Clicking or tabbing into the text box also closes the examples popover.
          onMouseDown={() => setExamplesOpen(false)}
          onFocus={() => setExamplesOpen(false)}
          rows={1}
          placeholder={INPUT_PLACEHOLDER_BY_PRESET[preset]}
          aria-label={CHAT_LABELS.inputAriaLabel}
          className="field-sizing-content max-h-40 min-h-14 flex-1 resize-none bg-transparent px-1 py-3 text-sm text-foreground outline-none caret-foreground focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 placeholder:text-muted-foreground dark:caret-[#2A1810] dark:font-spooky dark:text-base dark:tracking-wide dark:text-[#2A1810] dark:placeholder:text-[#7A5438]"
        />
        {/* Clear chat sits on the right, just left of the send control. */}
        {showClearButton && hasMessages && (
          <>
            {/* Light mode: plain trash icon, clears instantly. */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clearChat}
              title={CHAT_LABELS.clearChat}
              aria-label={CHAT_LABELS.clearChatAriaLabel}
              className="shrink-0 rounded-full text-muted-foreground hover:text-destructive dark:hidden"
            >
              <Trash2 />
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
        {/* Dark mode: reserves room for the hanging bat so text and the trash button never sit under it. */}
        <span aria-hidden="true" className="hidden w-8 shrink-0 dark:block" />
        {/* Light mode: classic round send button. */}
        <Button
          type="button"
          size="icon"
          onClick={submit}
          disabled={!canSend}
          aria-label={CHAT_LABELS.sendAriaLabel}
          className="rounded-full dark:hidden"
        >
          <SendHorizontal />
        </Button>
      </div>
      {/* Dark mode: a bat hangs from the top edge of the input box and is the send button. */}
      <BatSendButton
        ref={batRef}
        onSend={submit}
        disabled={!canSend}
        ariaLabel={CHAT_LABELS.sendAriaLabel}
        className="absolute right-7 top-0.5 z-10 hidden dark:flex"
      />
    </div>
  )
}

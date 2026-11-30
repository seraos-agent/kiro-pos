"use client"

import { useState, type FormEvent } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DEMO_SUPERVISOR_PIN,
  SUPERVISOR_PIN_LABELS,
} from "@/lib/shift-labels.utils"
import { cn } from "@/lib/utils"
import { useTransactionStore } from "@/store/transaction-store"

interface SupervisorPinModalProps {
  open: boolean
  transactionId: string | null
  onClose: () => void
}

interface PinFormProps {
  transactionId: string | null
  onClose: () => void
}

/** Mounted only while the dialog is open, so PIN and error state reset on every open. */
function PinForm({ transactionId, onClose }: PinFormProps) {
  const voidTransactionById = useTransactionStore((s) => s.voidTransactionById)
  const [pin, setPin] = useState("")
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pin !== DEMO_SUPERVISOR_PIN) {
      setError(SUPERVISOR_PIN_LABELS.errorWrongPin)
      return
    }
    if (transactionId === null) {
      setError(SUPERVISOR_PIN_LABELS.errorVoidFailed)
      return
    }
    const result = voidTransactionById(transactionId)
    if (result === null) {
      setError(SUPERVISOR_PIN_LABELS.errorVoidFailed)
      return
    }
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-3 px-5 pb-4">
        <Dialog.Description className="text-sm text-muted-foreground">
          {SUPERVISOR_PIN_LABELS.description}
        </Dialog.Description>
        <label
          htmlFor="supervisor-pin-input"
          className="text-sm font-medium text-foreground"
        >
          {SUPERVISOR_PIN_LABELS.pinLabel}
        </label>
        <input
          id="supervisor-pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value)
            setError(null)
          }}
          aria-invalid={error !== null}
          className={cn(
            "h-10 w-full rounded-xl border border-border bg-surface-alt px-3 text-sm tabular-nums text-foreground",
            "focus:outline-none focus:ring-2 focus:ring-ring/50"
          )}
        />
        <p className="text-xs text-muted-foreground">
          {SUPERVISOR_PIN_LABELS.hint}
        </p>
        {error !== null && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row">
        <Button type="submit" variant="destructive" className="flex-1">
          {SUPERVISOR_PIN_LABELS.confirm}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={onClose}
        >
          {SUPERVISOR_PIN_LABELS.cancel}
        </Button>
      </div>
    </form>
  )
}

export function SupervisorPinModal({
  open,
  transactionId,
  onClose,
}: SupervisorPinModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-sm flex-col",
            "rounded-2xl border border-border bg-surface shadow-xl focus:outline-none"
          )}
        >
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <Dialog.Title className="text-base font-semibold text-foreground">
              {SUPERVISOR_PIN_LABELS.title}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label={SUPERVISOR_PIN_LABELS.cancel}
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          <PinForm transactionId={transactionId} onClose={onClose} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

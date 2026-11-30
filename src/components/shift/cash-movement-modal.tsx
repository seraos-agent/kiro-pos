"use client"

import { useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { validateCashAmount } from "@/lib/shift.utils"
import {
  CASH_MOVEMENT_TYPE_LABELS,
  SHIFT_LABELS,
} from "@/lib/shift-labels.utils"
import { cn } from "@/lib/utils"
import { useShiftStore } from "@/store/shift-store"

type MovementType = "in" | "out"

const MOVEMENT_TYPES: readonly MovementType[] = ["in", "out"]

interface CashMovementModalProps {
  open: boolean
  expectedCash: number
  onClose: () => void
}

const INPUT_CLASS =
  "h-9 w-full rounded-lg border border-border bg-surface-alt px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

export function CashMovementModal({
  open,
  expectedCash,
  onClose,
}: CashMovementModalProps) {
  const [type, setType] = useState<MovementType>("in")
  const [amountRaw, setAmountRaw] = useState("")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setType("in")
    setAmountRaw("")
    setReason("")
    setError(null)
  }

  function handleClose() {
    reset()
    onClose()
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const amount = validateCashAmount(amountRaw)
    if (amount === null) {
      setError(SHIFT_LABELS.errorInvalidCashAmount)
      return
    }
    if (reason.trim() === "") {
      setError(SHIFT_LABELS.errorReasonRequired)
      return
    }
    if (type === "out" && amount > expectedCash) {
      setError(SHIFT_LABELS.errorCashOutExceedsExpected)
      return
    }
    const ok = useShiftStore
      .getState()
      .addCashMovement(type, amount, reason, expectedCash)
    if (!ok) {
      setError(SHIFT_LABELS.errorMovementRejected)
      return
    }
    handleClose()
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-sm flex-col",
            "rounded-2xl border border-border bg-surface shadow-xl focus:outline-none"
          )}
        >
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <Dialog.Title className="text-base font-semibold text-foreground">
              {SHIFT_LABELS.cashMovementTitle}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label={SHIFT_LABELS.cancel}
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="flex flex-col gap-3 overflow-y-auto px-5 pb-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {SHIFT_LABELS.cashMovementType}
                </span>
                <div
                  role="radiogroup"
                  aria-label={SHIFT_LABELS.cashMovementType}
                  className="flex gap-1 rounded-xl bg-surface-alt p-1"
                >
                  {MOVEMENT_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={type === t}
                      onClick={() => {
                        setType(t)
                        setError(null)
                      }}
                      className={cn(
                        "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                        type === t
                          ? "bg-surface text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {CASH_MOVEMENT_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {SHIFT_LABELS.cashMovementAmount}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountRaw}
                  onChange={(e) => {
                    setAmountRaw(e.target.value)
                    setError(null)
                  }}
                  placeholder="0.00"
                  aria-invalid={error !== null}
                  className={cn(INPUT_CLASS, "tabular-nums")}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {SHIFT_LABELS.cashMovementReason}
                </span>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value)
                    setError(null)
                  }}
                  aria-invalid={error !== null}
                  className={INPUT_CLASS}
                />
              </label>

              {error !== null && (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              )}
            </div>

            <div className="flex gap-2 border-t border-border px-5 py-4">
              <Button type="submit" className="flex-1">
                {SHIFT_LABELS.cashMovementSubmit}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={handleClose}
              >
                {SHIFT_LABELS.cancel}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

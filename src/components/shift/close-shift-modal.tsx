"use client"

import { useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { computeVariance, validateOpeningFloat } from "@/lib/shift.utils"
import { cn, formatPrice } from "@/lib/utils"
import { useShiftStore } from "@/store/shift-store"

interface CloseShiftModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Expected cash in the drawer (computeExpectedCash). */
  expectedCash: number
  /** Net cash from sales since the shift opened (computeCashSalesNet). */
  cashSalesNet: number
}

function formatVariance(value: number): string {
  if (value > 0) return `+${formatPrice(value)}`
  if (value < 0) return `-${formatPrice(Math.abs(value))}`
  return formatPrice(0)
}

export function CloseShiftModal({
  open,
  onOpenChange,
  expectedCash,
  cashSalesNet,
}: CloseShiftModalProps) {
  const closeShift = useShiftStore((s) => s.closeShift)
  const [countedRaw, setCountedRaw] = useState("")
  const [error, setError] = useState<string | null>(null)

  // Accepts only a number >= 0 (same rule as the opening float).
  const counted = validateOpeningFloat(countedRaw)
  const variance =
    counted !== null ? computeVariance(expectedCash, counted) : null

  function handleOpenChange(next: boolean) {
    if (!next) {
      setCountedRaw("")
      setError(null)
    }
    onOpenChange(next)
  }

  function handleConfirm() {
    if (counted === null) {
      setError(SHIFT_LABELS.errorInvalidCountedCash)
      return
    }
    const result = closeShift(counted, cashSalesNet)
    if (!result) {
      setError(SHIFT_LABELS.errorCloseRejected)
      return
    }
    handleOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-md flex-col",
            "rounded-2xl border border-border bg-surface shadow-xl focus:outline-none"
          )}
        >
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <Dialog.Title className="text-base font-semibold text-foreground">
              {SHIFT_LABELS.closeShiftTitle}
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

          <div className="flex flex-col gap-3 overflow-y-auto px-5 pb-4">
            <div className="flex items-center justify-between rounded-xl bg-surface-alt px-3 py-2.5 text-sm">
              <span className="text-muted-foreground">
                {SHIFT_LABELS.expectedCash}
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatPrice(expectedCash)}
              </span>
            </div>

            <label className="flex flex-col gap-1.5 text-sm text-foreground">
              {SHIFT_LABELS.countedCash}
              <input
                type="text"
                inputMode="decimal"
                value={countedRaw}
                onChange={(e) => {
                  setCountedRaw(e.target.value)
                  setError(null)
                }}
                placeholder="0.00"
                aria-invalid={error !== null}
                className="h-9 rounded-lg border border-border bg-surface-alt px-3 text-sm tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            {variance !== null && (
              <div
                aria-live="polite"
                className="flex items-center justify-between rounded-xl bg-surface-alt px-3 py-2.5 text-sm"
              >
                <span className="text-muted-foreground">
                  {SHIFT_LABELS.variance}
                </span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    variance === 0 && "text-foreground",
                    variance > 0 && "text-success",
                    variance < 0 && "text-destructive"
                  )}
                >
                  {formatVariance(variance)}
                </span>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row">
            <Button className="flex-1" onClick={handleConfirm}>
              {SHIFT_LABELS.closeShiftConfirm}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => handleOpenChange(false)}
            >
              {SHIFT_LABELS.cancel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

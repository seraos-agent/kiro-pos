"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { STORE_NAMES } from "@/lib/checkout-labels.utils"
import { distinctPaymentMethods } from "@/lib/report.utils"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { cn, formatPrice } from "@/lib/utils"
import { useUiStore } from "@/store/ui-store"
import type { Transaction } from "@/types/transaction.types"

interface TransactionRowProps {
  transaction: Transaction
  onVoid: (transactionId: string) => void
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function TransactionRow({ transaction, onVoid }: TransactionRowProps) {
  const openReceipt = useUiStore((s) => s.openReceipt)
  const isPaid = transaction.status === "PAID"

  return (
    <li className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-surface-alt/60 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-all text-sm font-semibold tabular-nums text-foreground">
            {transaction.id}
          </span>
          <Badge
            variant="outline"
            className={cn(
              isPaid
                ? "border-success/40 text-success"
                : "border-destructive/40 text-destructive"
            )}
          >
            {isPaid ? SHIFT_LABELS.statusPaid : SHIFT_LABELS.statusVoided}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          <span className="tabular-nums">{formatTime(transaction.timestamp)}</span>
          {" · "}
          {STORE_NAMES[transaction.preset]}
          {" · "}
          {distinctPaymentMethods(transaction).join(", ")}
        </p>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <span className="text-base font-bold tabular-nums text-foreground">
          {formatPrice(transaction.totals.grandTotal)}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openReceipt(transaction.id)}
          >
            {SHIFT_LABELS.receipt}
          </Button>
          {isPaid && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive"
              onClick={() => onVoid(transaction.id)}
            >
              {SHIFT_LABELS.void}
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

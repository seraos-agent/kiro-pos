"use client"

import { useState } from "react"
import { computeTotals, useCartStore } from "@/store/cart-store"
import {
  filterHeldBillsByPreset,
  useHeldBillsStore,
} from "@/store/held-bills-store"
import { useUiStore } from "@/store/ui-store"
import { getAppConfig } from "@/lib/app-registry"
import { HELD_BILLS_LABELS } from "@/lib/checkout-labels.utils"
import { formatPrice, cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { HeldBill } from "@/types/transaction.types"

function formatHeldTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

export function HeldBillsStrip() {
  const preset = useUiStore((s) => s.preset)
  const heldBills = useHeldBillsStore((s) => s.heldBills)
  const removeHeldBill = useHeldBillsStore((s) => s.removeHeldBill)
  const discardHeldBill = useHeldBillsStore((s) => s.discardHeldBill)
  const cartItemCount = useCartStore((s) => s.items.length)
  const loadItemsFromBill = useCartStore((s) => s.loadItemsFromBill)

  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null)

  const bills = filterHeldBillsByPreset(heldBills, preset)
  if (bills.length === 0) return null

  function handleResume(bill: HeldBill) {
    if (cartItemCount > 0) {
      setBlockedMessage(HELD_BILLS_LABELS.errorCartNotEmpty)
      return
    }
    setBlockedMessage(null)
    setConfirmingId(null)
    removeHeldBill(bill.id)
    loadItemsFromBill(bill.items, bill.orderConfig)
  }

  function handleConfirmDelete(id: string) {
    discardHeldBill(id)
    setConfirmingId(null)
  }

  return (
    <div className="flex flex-col gap-2 px-4 pt-3">
      <span className="text-xs font-medium text-muted-foreground">
        {HELD_BILLS_LABELS.title}
      </span>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {bills.map((bill) => {
          const totals = computeTotals(
            bill.items,
            bill.preset,
            bill.orderConfig.orderDiscount
          )
          const itemCount = bill.items.reduce((sum, i) => sum + i.quantity, 0)
          const isConfirming = confirmingId === bill.id
          const showTable =
            getAppConfig(bill.preset).features.tables &&
            bill.orderConfig.type === "dine-in" &&
            bill.orderConfig.tableNumber !== undefined

          return (
            <div
              key={bill.id}
              className={cn(
                "flex min-w-48 shrink-0 flex-col gap-2 rounded-lg border border-border",
                "bg-surface-alt p-3 text-xs"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground tabular-nums">
                  {itemCount} {HELD_BILLS_LABELS.items}
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatPrice(totals.grandTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span>
                  {showTable
                    ? `${HELD_BILLS_LABELS.table} ${bill.orderConfig.tableNumber}`
                    : ""}
                </span>
                <span className="tabular-nums">
                  {HELD_BILLS_LABELS.heldAt} {formatHeldTime(bill.createdAt)}
                </span>
              </div>

              {isConfirming ? (
                <div className="flex flex-col gap-2">
                  <span className="text-muted-foreground">
                    {HELD_BILLS_LABELS.confirmDelete}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleConfirmDelete(bill.id)}
                    >
                      {HELD_BILLS_LABELS.confirmDeleteYes}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setConfirmingId(null)}
                    >
                      {HELD_BILLS_LABELS.confirmDeleteNo}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-accent text-accent-fg"
                    onClick={() => handleResume(bill)}
                  >
                    {HELD_BILLS_LABELS.resume}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setBlockedMessage(null)
                      setConfirmingId(bill.id)
                    }}
                  >
                    {HELD_BILLS_LABELS.delete}
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {blockedMessage && (
        <p role="alert" className="text-xs text-destructive">
          {blockedMessage}
        </p>
      )}
    </div>
  )
}

"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { Printer, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { KitchenTicketView } from "@/components/pos/kitchen-ticket-view"
import { ReceiptView } from "@/components/pos/receipt-view"
import { getAppConfig } from "@/lib/app-registry"
import {
  KITCHEN_TICKET_LABELS,
  RECEIPT_LABELS,
  STORE_NAMES,
} from "@/lib/checkout-labels.utils"
import { cn } from "@/lib/utils"
import { useTransactionStore } from "@/store/transaction-store"
import { useUiStore } from "@/store/ui-store"

type PrintTarget = "receipt" | "kitchen-ticket"

const PRINT_FALLBACK_MS = 60_000

function clearPrintTarget() {
  delete document.body.dataset.printTarget
}

export function ReceiptModal() {
  const receiptTransactionId = useUiStore((s) => s.receiptTransactionId)
  const closeReceipt = useUiStore((s) => s.closeReceipt)
  const transaction = useTransactionStore((s) =>
    receiptTransactionId
      ? s.transactions.find((t) => t.id === receiptTransactionId)
      : undefined
  )
  const [tab, setTab] = useState<PrintTarget>("receipt")
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cleanup = useCallback(() => {
    if (fallbackTimer.current !== null) {
      clearTimeout(fallbackTimer.current)
      fallbackTimer.current = null
    }
    clearPrintTarget()
  }, [])

  useEffect(() => cleanup, [cleanup])

  function handlePrint(target: PrintTarget) {
    document.body.dataset.printTarget = target
    window.addEventListener("afterprint", cleanup, { once: true })
    fallbackTimer.current = setTimeout(cleanup, PRINT_FALLBACK_MS)
    window.print()
  }

  function handleClose() {
    cleanup()
    setTab("receipt")
    closeReceipt()
  }

  const open = transaction !== undefined
  const showKitchen = transaction ? getAppConfig(transaction.preset).features.kitchenTicket : false
  const activeTab: PrintTarget = showKitchen ? tab : "receipt"

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && handleClose()}>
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
              {RECEIPT_LABELS.title}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label={RECEIPT_LABELS.close}
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          {showKitchen && (
            <div
              role="tablist"
              className="mx-5 mb-3 flex gap-1 rounded-xl bg-surface-alt p-1"
            >
              {(
                [
                  ["receipt", RECEIPT_LABELS.receiptTab],
                  ["kitchen-ticket", RECEIPT_LABELS.kitchenTicketTab],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    activeTab === id
                      ? "bg-surface text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="flex min-h-0 flex-1 justify-center overflow-y-auto px-5 pb-3">
            {transaction &&
              (activeTab === "receipt" ? (
                <ReceiptView
                  transaction={transaction}
                  storeName={STORE_NAMES[transaction.preset]}
                />
              ) : (
                <KitchenTicketView transaction={transaction} />
              ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row">
            <Button
              className="flex-1"
              onClick={() => handlePrint(activeTab)}
            >
              <Printer size={16} />
              {activeTab === "receipt"
                ? RECEIPT_LABELS.printReceipt
                : KITCHEN_TICKET_LABELS.print}
            </Button>
            <Button variant="outline" className="flex-1" onClick={handleClose}>
              {RECEIPT_LABELS.close}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

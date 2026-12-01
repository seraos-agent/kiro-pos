"use client"

import { useMemo, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getAppConfig } from "@/lib/app-registry"
import { cn, formatPrice } from "@/lib/utils"
import { PAYMENT_LABELS } from "@/lib/checkout-labels.utils"
import {
  MAX_REFERENCE_CODE_LENGTH,
  canConfirm,
  clampReferenceCode,
  computeChange,
  computeRemaining,
  sumNonCash,
  sumPaid,
  validateAmount,
} from "@/lib/payment.utils"
import { roundHalfUp } from "@/lib/money.utils"
import { useCartStore } from "@/store/cart-store"
import { useTransactionStore } from "@/store/transaction-store"
import { useUiStore } from "@/store/ui-store"
import type { PaymentLine, PaymentMethod } from "@/types/transaction.types"

const QUICK_CASH_AMOUNTS: readonly number[] = [10, 20, 50, 100]

const METHODS: ReadonlyArray<{ method: PaymentMethod; label: string }> = [
  { method: "Cash", label: PAYMENT_LABELS.methodCash },
  { method: "Card", label: PAYMENT_LABELS.methodCard },
  { method: "QR Pay", label: PAYMENT_LABELS.methodQrPay },
]

const CHIP_BASE =
  "rounded-lg border px-3 py-2 text-sm font-medium transition-colors tabular-nums"
const CHIP_IDLE =
  "border-border bg-surface-alt text-foreground hover:bg-border"
const CHIP_ACTIVE = "border-accent bg-accent/10 text-accent"

export function PaymentModal() {
  const open = useUiStore((s) => s.paymentOpen)
  const preset = useUiStore((s) => s.preset)
  const closePayment = useUiStore((s) => s.closePayment)
  const openReceipt = useUiStore((s) => s.openReceipt)
  const items = useCartStore((s) => s.items)
  const orderConfig = useCartStore((s) => s.orderConfig)
  const getTotals = useCartStore((s) => s.getTotals)
  const clearAfterCheckout = useCartStore((s) => s.clearAfterCheckout)
  const addTransaction = useTransactionStore((s) => s.addTransaction)

  const [split, setSplit] = useState(false)
  const [method, setMethod] = useState<PaymentMethod>("Cash")
  const [amountRaw, setAmountRaw] = useState("")
  const [referenceCode, setReferenceCode] = useState("")
  const [splitLines, setSplitLines] = useState<PaymentLine[]>([])
  const [error, setError] = useState<string | null>(null)

  const totals = useMemo(
    () => getTotals(preset),
    // items/orderConfig drive the totals; getTotals reads them from the store.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getTotals, preset, items, orderConfig]
  )
  const grandTotal = totals.grandTotal
  const isCash = method === "Cash"

  const lines: PaymentLine[] = useMemo(() => {
    if (split) return splitLines
    if (isCash) {
      const tendered = validateAmount(amountRaw)
      return tendered === null ? [] : [{ method: "Cash", amount: tendered }]
    }
    if (grandTotal <= 0) return []
    const ref = referenceCode.trim()
    return [
      {
        method,
        amount: grandTotal,
        ...(ref ? { referenceCode: ref } : {}),
      },
    ]
  }, [split, splitLines, isCash, amountRaw, grandTotal, method, referenceCode])

  const totalPaid = sumPaid(lines)
  const remaining = computeRemaining(grandTotal, lines)
  const change = computeChange(grandTotal, lines)
  const confirmEnabled =
    items.length > 0 && lines.length > 0 && canConfirm(grandTotal, lines)

  function resetState() {
    setSplit(false)
    setMethod("Cash")
    setAmountRaw("")
    setReferenceCode("")
    setSplitLines([])
    setError(null)
  }

  function handleCancel() {
    resetState()
    closePayment()
  }

  function handleSelectMethod(next: PaymentMethod) {
    setMethod(next)
    setError(null)
  }

  function handleToggleSplit() {
    setSplit((prev) => !prev)
    setSplitLines([])
    setAmountRaw("")
    setReferenceCode("")
    setError(null)
  }

  function handleAddLine() {
    const amount = validateAmount(amountRaw)
    if (amount === null) {
      setError(PAYMENT_LABELS.errorInvalidAmount)
      return
    }
    const ref = referenceCode.trim()
    const next: PaymentLine = {
      method,
      amount,
      ...(method !== "Cash" && ref ? { referenceCode: ref } : {}),
    }
    if (method !== "Cash" && sumNonCash([...splitLines, next]) > grandTotal) {
      setError(PAYMENT_LABELS.errorNonCashExceeds)
      return
    }
    setSplitLines((prev) => [...prev, next])
    setAmountRaw("")
    setReferenceCode("")
    setError(null)
  }

  function handleRemoveLine(index: number) {
    setSplitLines((prev) => prev.filter((_, i) => i !== index))
    setError(null)
  }

  function handleFillRemaining() {
    if (remaining > 0) setAmountRaw(remaining.toFixed(2))
    setError(null)
  }

  function handleConfirm() {
    if (!confirmEnabled) return
    const tableNumber =
      getAppConfig(preset).features.tables && orderConfig.type === "dine-in"
        ? orderConfig.tableNumber
        : undefined
    const transaction = addTransaction({
      preset,
      orderType: orderConfig.type,
      tableNumber,
      items: items.map((i) => ({ ...i })),
      totals,
      paymentParts: lines,
      changeAmount: change,
    })
    clearAfterCheckout()
    resetState()
    closePayment()
    openReceipt(transaction.id)
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && handleCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl",
            "focus:outline-none"
          )}
        >
          <div className="mb-4 flex items-start justify-between">
            <div>
              <Dialog.Title className="text-base font-semibold text-foreground">
                {PAYMENT_LABELS.title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-muted-foreground">
                {PAYMENT_LABELS.description}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label={PAYMENT_LABELS.close}
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <div className="mb-4 flex items-center justify-between rounded-xl bg-surface-alt px-4 py-3">
            <span className="text-sm text-muted-foreground">
              {PAYMENT_LABELS.grandTotal}
            </span>
            <span className="text-xl font-bold tabular-nums text-foreground">
              {formatPrice(grandTotal)}
            </span>
          </div>

          <div
            role="group"
            aria-label={PAYMENT_LABELS.method}
            className="mb-3 grid grid-cols-3 gap-2"
          >
            {METHODS.map((m) => (
              <button
                key={m.method}
                type="button"
                aria-pressed={method === m.method}
                onClick={() => handleSelectMethod(m.method)}
                className={cn(
                  CHIP_BASE,
                  method === m.method ? CHIP_ACTIVE : CHIP_IDLE
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="mb-3 flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={split}
              onChange={handleToggleSplit}
              className="size-4 accent-accent"
            />
            {PAYMENT_LABELS.splitPayment}
          </label>
          {split && (
            <p className="mb-3 text-xs text-muted-foreground">
              {PAYMENT_LABELS.splitHint}
            </p>
          )}

          {(split || isCash) && (
            <div className="mb-3 flex flex-col gap-2">
              {isCash && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAmountRaw(
                        (split ? remaining : grandTotal).toFixed(2)
                      )
                      setError(null)
                    }}
                    className={cn(CHIP_BASE, CHIP_IDLE)}
                  >
                    {PAYMENT_LABELS.exact}
                  </button>
                  {QUICK_CASH_AMOUNTS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setAmountRaw(value.toFixed(2))
                        setError(null)
                      }}
                      className={cn(CHIP_BASE, CHIP_IDLE)}
                    >
                      {formatPrice(value)}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountRaw}
                  onChange={(e) => {
                    setAmountRaw(e.target.value)
                    setError(null)
                  }}
                  placeholder="0.00"
                  aria-label={
                    split ? PAYMENT_LABELS.amount : PAYMENT_LABELS.cashReceived
                  }
                  aria-invalid={error !== null}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface-alt px-3 text-sm tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
                {split && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleFillRemaining}
                      disabled={remaining <= 0}
                    >
                      {PAYMENT_LABELS.fillRemaining}
                    </Button>
                    <Button type="button" size="sm" onClick={handleAddLine}>
                      {PAYMENT_LABELS.add}
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {split && !isCash && (
            <div className="mb-3 flex flex-col gap-2">
              <input
                type="text"
                value={referenceCode}
                onChange={(e) =>
                  setReferenceCode(clampReferenceCode(e.target.value))
                }
                maxLength={MAX_REFERENCE_CODE_LENGTH}
                placeholder={PAYMENT_LABELS.referenceCode}
                aria-label={PAYMENT_LABELS.referenceCode}
                className="h-9 rounded-lg border border-border bg-surface-alt px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          )}

          {!split && !isCash && (
            <div className="mb-3 flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">
                {PAYMENT_LABELS.cardQrFullHint}
              </p>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) =>
                  setReferenceCode(clampReferenceCode(e.target.value))
                }
                maxLength={MAX_REFERENCE_CODE_LENGTH}
                placeholder={PAYMENT_LABELS.referenceCode}
                aria-label={PAYMENT_LABELS.referenceCode}
                className="h-9 rounded-lg border border-border bg-surface-alt px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="mb-3 text-xs text-destructive">
              {error}
            </p>
          )}

          {split && (
            <div className="mb-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                {PAYMENT_LABELS.paymentLines}
              </p>
              {splitLines.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {PAYMENT_LABELS.noPayments}
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {splitLines.map((line, index) => (
                    <li
                      key={`${line.method}-${index}`}
                      className="flex items-center justify-between rounded-lg bg-surface-alt px-3 py-2 text-sm"
                    >
                      <span className="text-foreground">
                        {line.method}
                        {line.referenceCode ? ` · ${line.referenceCode}` : ""}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums text-foreground">
                          {formatPrice(line.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(index)}
                          aria-label={PAYMENT_LABELS.remove}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <X size={14} />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <dl className="mb-4 flex flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{PAYMENT_LABELS.totalPaid}</dt>
              <dd className="tabular-nums text-foreground">
                {formatPrice(totalPaid)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{PAYMENT_LABELS.remaining}</dt>
              <dd className="tabular-nums text-foreground">
                {formatPrice(remaining)}
              </dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt className="text-foreground">{PAYMENT_LABELS.change}</dt>
              <dd className="tabular-nums text-accent">
                {formatPrice(roundHalfUp(change))}
              </dd>
            </div>
          </dl>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleCancel}
            >
              {PAYMENT_LABELS.cancel}
            </Button>
            <Button
              type="button"
              className="flex-1"
              disabled={!confirmEnabled}
              onClick={handleConfirm}
            >
              {PAYMENT_LABELS.completePayment}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

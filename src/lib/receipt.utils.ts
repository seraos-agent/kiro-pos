import type { CartItem } from "@/types/pos.types"
import type { Transaction } from "@/types/transaction.types"
import {
  KITCHEN_TICKET_LABELS,
  PRESET_LABELS,
  RECEIPT_LABELS,
  STORE_NAMES,
} from "@/lib/checkout-labels.utils"
import { getAppConfig } from "@/lib/app-registry"
import { roundHalfUp } from "@/lib/money.utils"
import { formatPrice } from "@/lib/utils"

export type ReceiptLineKind =
  | "title"
  | "meta"
  | "item"
  | "detail"
  | "row"
  | "emphasis"

export interface ReceiptLine {
  kind: ReceiptLineKind
  label: string
  value?: string
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatDeduction(amount: number): string {
  return "-" + formatPrice(amount)
}

function itemDiscountAmount(item: CartItem): number {
  const discount = item.manualDiscount
  if (!discount) return 0
  const perUnit =
    discount.type === "percent"
      ? item.price * (discount.value / 100)
      : Math.min(discount.value, item.price)
  return roundHalfUp(perUnit * item.quantity)
}

export function buildReceiptLines(
  transaction: Transaction,
  storeName: string = STORE_NAMES[transaction.preset]
): ReceiptLine[] {
  const { totals, preset } = transaction
  const lines: ReceiptLine[] = [
    { kind: "title", label: storeName },
    { kind: "meta", label: RECEIPT_LABELS.invoice, value: transaction.id },
    {
      kind: "meta",
      label: RECEIPT_LABELS.date,
      value: formatDate(transaction.timestamp),
    },
    {
      kind: "meta",
      label: RECEIPT_LABELS.time,
      value: formatTime(transaction.timestamp),
    },
    { kind: "meta", label: RECEIPT_LABELS.preset, value: PRESET_LABELS[preset] },
  ]

  if (getAppConfig(preset).features.tables) {
    const isDineIn = transaction.orderType === "dine-in"
    lines.push({
      kind: "meta",
      label: RECEIPT_LABELS.orderType,
      value: isDineIn ? RECEIPT_LABELS.dineIn : RECEIPT_LABELS.takeaway,
    })
    if (isDineIn && transaction.tableNumber !== undefined) {
      lines.push({
        kind: "meta",
        label: RECEIPT_LABELS.table,
        value: String(transaction.tableNumber),
      })
    }
  }

  for (const item of transaction.items) {
    lines.push({
      kind: "item",
      label: item.name,
      value: formatPrice(roundHalfUp(item.price * item.quantity)),
    })
    lines.push({
      kind: "detail",
      label: `${item.quantity} ${RECEIPT_LABELS.quantitySeparator} ${formatPrice(item.price)}`,
    })
    const saving = itemDiscountAmount(item)
    if (item.manualDiscount && saving > 0) {
      lines.push({
        kind: "detail",
        label: RECEIPT_LABELS.itemDiscount,
        value: formatDeduction(saving),
      })
    }
    if (item.note) {
      lines.push({
        kind: "detail",
        label: `${RECEIPT_LABELS.note}: ${item.note}`,
      })
    }
  }

  lines.push(
    { kind: "row", label: RECEIPT_LABELS.subtotal, value: formatPrice(totals.subtotal) },
    {
      kind: "row",
      label: RECEIPT_LABELS.itemDiscountTotal,
      value: formatDeduction(totals.itemDiscountTotal),
    },
    {
      kind: "row",
      label: RECEIPT_LABELS.orderDiscount,
      value: formatDeduction(totals.orderDiscount),
    }
  )
  if (getAppConfig(preset).serviceChargeRate > 0) {
    lines.push({
      kind: "row",
      label: RECEIPT_LABELS.service,
      value: formatPrice(totals.serviceCharge),
    })
  }
  lines.push(
    { kind: "row", label: RECEIPT_LABELS.tax, value: formatPrice(totals.tax) },
    {
      kind: "emphasis",
      label: RECEIPT_LABELS.grandTotal,
      value: formatPrice(totals.grandTotal),
    }
  )

  for (const part of transaction.paymentParts) {
    const ref = part.referenceCode
      ? ` (${RECEIPT_LABELS.reference}: ${part.referenceCode})`
      : ""
    lines.push({
      kind: "row",
      label: `${part.method}${ref}`,
      value: formatPrice(part.amount),
    })
  }

  const totalPaid = roundHalfUp(
    transaction.paymentParts.reduce((sum, p) => sum + p.amount, 0)
  )
  lines.push(
    { kind: "row", label: RECEIPT_LABELS.totalPaid, value: formatPrice(totalPaid) },
    {
      kind: "row",
      label: RECEIPT_LABELS.changeDue,
      value: formatPrice(transaction.changeAmount),
    }
  )

  return lines
}

export function buildKitchenTicketLines(transaction: Transaction): ReceiptLine[] {
  const isDineIn = transaction.orderType === "dine-in"
  const lines: ReceiptLine[] = [
    { kind: "title", label: KITCHEN_TICKET_LABELS.title },
    { kind: "meta", label: KITCHEN_TICKET_LABELS.invoice, value: transaction.id },
    {
      kind: "meta",
      label: KITCHEN_TICKET_LABELS.time,
      value: formatTime(transaction.timestamp),
    },
    {
      kind: "meta",
      label: KITCHEN_TICKET_LABELS.orderType,
      value: isDineIn ? KITCHEN_TICKET_LABELS.dineIn : KITCHEN_TICKET_LABELS.takeaway,
    },
  ]
  if (isDineIn && transaction.tableNumber !== undefined) {
    lines.push({
      kind: "meta",
      label: KITCHEN_TICKET_LABELS.table,
      value: String(transaction.tableNumber),
    })
  }
  for (const item of transaction.items) {
    lines.push({
      kind: "item",
      label: `${item.quantity}${KITCHEN_TICKET_LABELS.quantitySeparator} ${item.name}`,
    })
    if (item.note) {
      lines.push({
        kind: "detail",
        label: `${KITCHEN_TICKET_LABELS.note}: ${item.note}`,
      })
    }
  }
  return lines
}

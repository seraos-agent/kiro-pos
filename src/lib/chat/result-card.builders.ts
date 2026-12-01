import { formatPrice } from "@/lib/utils"
import { APPROVAL_LABELS, RESULT_LABELS } from "@/lib/chat/chat-labels.utils"
import type { ResultCardData } from "@/types/chat.types"
import type { CartItem } from "@/types/pos.types"

/** Pure builders for Result_Card data. No store access. */

export interface AddedLine {
  name: string
  quantity: number
  note?: string
}

export interface SearchHit {
  name: string
  price: number
}

function lineLabel(name: string, quantity: number): string {
  return `${quantity} × ${name}`
}

export function buildItemsAddedCard(
  added: AddedLine[],
  grandTotal?: number
): ResultCardData {
  return {
    kind: "items-added",
    lines: [
      RESULT_LABELS.itemsAdded,
      ...added.map((a) =>
        a.note ? `${lineLabel(a.name, a.quantity)} (${a.note})` : lineLabel(a.name, a.quantity)
      ),
    ],
    ...(grandTotal !== undefined ? { grandTotal } : {}),
  }
}

export function buildItemRemovedCard(name: string, quantity: number): ResultCardData {
  return {
    kind: "item-removed",
    lines: [RESULT_LABELS.itemRemoved, lineLabel(name, quantity)],
  }
}

export function buildQuantitySetCard(
  name: string,
  quantity: number,
  grandTotal?: number
): ResultCardData {
  return {
    kind: "quantity-set",
    lines: [RESULT_LABELS.quantitySet, lineLabel(name, quantity)],
    ...(grandTotal !== undefined ? { grandTotal } : {}),
  }
}

export function buildStockCheckCard(name: string, stock: number): ResultCardData {
  return {
    kind: "stock-check",
    lines: [`${RESULT_LABELS.stockCheck}: ${name}`, String(stock)],
  }
}

export function buildProductSearchCard(hits: SearchHit[]): ResultCardData {
  if (hits.length === 0) {
    return { kind: "product-search", lines: [RESULT_LABELS.noSearchResults] }
  }
  return {
    kind: "product-search",
    lines: [
      RESULT_LABELS.searchResults,
      ...hits.map((h) => `${h.name} — ${formatPrice(h.price)}`),
    ],
  }
}

export function buildSalesSummaryCard(count: number, total: number): ResultCardData {
  return {
    kind: "sales-summary",
    lines: [RESULT_LABELS.salesSummary, `${RESULT_LABELS.transactions}: ${count}`],
    grandTotal: total,
  }
}

export function buildCartContentsCard(
  items: CartItem[],
  grandTotal: number
): ResultCardData {
  if (items.length === 0) {
    return { kind: "cart-contents", lines: [RESULT_LABELS.cartEmpty] }
  }
  return {
    kind: "cart-contents",
    lines: [
      RESULT_LABELS.cartContents,
      ...items.map((i) => `${lineLabel(i.name, i.quantity)} — ${formatPrice(i.price * i.quantity)}`),
    ],
    grandTotal,
  }
}

export function buildProductAddedCard(name: string, price: number, stock: number): ResultCardData {
  return {
    kind: "product-added",
    lines: [
      RESULT_LABELS.productAdded,
      `${name} — ${formatPrice(price)}`,
      `${RESULT_LABELS.stockLabel}: ${stock}`,
    ],
  }
}

export function buildProductRestockedCard(name: string, newStock: number): ResultCardData {
  return {
    kind: "product-restocked",
    lines: [RESULT_LABELS.productRestocked, `${name}: ${newStock}`],
  }
}

export function buildHoldConfirmedCard(tableLabel: string, itemCount: number): ResultCardData {
  return {
    kind: "hold-confirmed",
    lines: [RESULT_LABELS.billHeld, `${tableLabel} · ${itemCount}`],
  }
}

export function buildPresetSwitchedCard(presetLabel: string): ResultCardData {
  return { kind: "preset-switched", lines: [RESULT_LABELS.presetSwitched, presetLabel] }
}

export function buildThemeSwitchedCard(themeLabel: string): ResultCardData {
  return { kind: "theme-switched", lines: [RESULT_LABELS.themeSwitched, themeLabel] }
}

export function buildCheckoutConfirmedCard(
  invoiceId: string,
  method: string,
  grandTotal: number
): ResultCardData {
  return {
    kind: "checkout-confirmed",
    lines: [RESULT_LABELS.checkoutComplete, `${RESULT_LABELS.invoice}: ${invoiceId}`, method],
    grandTotal,
  }
}

export function buildDiscountAppliedCard(
  discount: { type: "percent" | "fixed"; value: number },
  grandTotal?: number
): ResultCardData {
  const valueText =
    discount.type === "percent" ? `${discount.value}%` : formatPrice(discount.value)
  return {
    kind: "discount-applied",
    lines: [APPROVAL_LABELS.discountApplied, valueText],
    ...(grandTotal !== undefined ? { grandTotal } : {}),
  }
}

export function buildCartClearedCard(): ResultCardData {
  return { kind: "cart-cleared", lines: [APPROVAL_LABELS.cartCleared] }
}

/** Voided transaction card. APPROVAL_LABELS.voided states that stock was restored. */
export function buildTransactionVoidedCard(
  invoiceId: string,
  grandTotal: number
): ResultCardData {
  return {
    kind: "transaction-voided",
    lines: [APPROVAL_LABELS.voided, `${RESULT_LABELS.invoice}: ${invoiceId}`],
    grandTotal,
  }
}

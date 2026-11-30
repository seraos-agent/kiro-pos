import type { ChoiceOption } from "@/types/chat.types"
import type {
  CartItem,
  DiscountSpec,
  OrderConfig,
  Product,
} from "@/types/pos.types"
import type { PaymentMethod, Transaction } from "@/types/transaction.types"

export type Preset = "fnb" | "retail"

export type ThemeName = "light" | "dark"

export interface AddClause {
  productPhrase: string
  quantity: number
  variantPhrase?: string
  note?: string
  tableNumber?: number
}

export type Intent =
  | { type: "add-items"; clauses: AddClause[] }
  | { type: "remove-item"; productPhrase: string }
  | { type: "set-quantity"; productPhrase: string; quantity: number }
  | { type: "hold-bill"; tableLabel: string }
  | { type: "stock-check"; productPhrase: string }
  | { type: "product-search"; query: string }
  | { type: "sales-summary" }
  | { type: "cart-contents" }
  | { type: "switch-preset"; preset: Preset }
  | { type: "switch-theme"; theme: ThemeName }
  | { type: "order-discount"; discount: DiscountSpec }
  | { type: "checkout"; method: PaymentMethod; tendered?: number }
  | { type: "clear-cart" }
  | { type: "void-transaction" }
  | { type: "unrecognized"; raw: string }

/**
 * Errors returned by the command engine (never thrown).
 * `no-transactions` (void with no PAID transaction) and `empty-cart`
 * (also used for clear cart on an empty cart) produce plain replies
 * with no proposal card.
 */
export type EngineError =
  | { code: "invalid-quantity" }
  | { code: "invalid-table"; validRange: [number, number] }
  | { code: "table-not-allowed-retail" }
  | { code: "out-of-stock"; productName: string }
  | { code: "insufficient-stock"; productName: string; available: number }
  | { code: "product-not-found" }
  | { code: "ambiguous-product"; options: ChoiceOption[] }
  | { code: "needs-variant"; options: ChoiceOption[] }
  | { code: "not-in-cart"; productPhrase: string }
  | { code: "empty-cart" }
  | { code: "empty-cart-hold" }
  | { code: "no-transactions" }
  | { code: "cart-empty-checkout" }
  | { code: "cash-shortfall"; shortfall: number }
  | { code: "cash-amount-missing" }
  | { code: "unrecognized" }

export interface ParseResult {
  intent: Intent
  error?: EngineError
}

/** Read-only plain-data view of the live stores, passed to `parseCommand`. */
export interface EngineSnapshot {
  preset: Preset
  /** Already filtered to the active preset. */
  products: Product[]
  cartItems: CartItem[]
  orderConfig: OrderConfig
  heldBillsCount: number
  transactionsToday: Transaction[]
  lastTransaction: Transaction | null
  /** True when at least one transaction has status "PAID" (void is possible). */
  hasPaidTransaction: boolean
  grandTotal: number
}

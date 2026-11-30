# Design Document

## Overview

This feature adds checkout to the `/pos` screen: an order-level discount, split payment across Cash/Card/QR Pay, a printable 58mm receipt, an F&B kitchen ticket, and hold-bill support. It extends `cart-store.ts` and adds `transaction-store.ts`, `held-bills-store.ts`, and four new components (`payment-modal`, `receipt-modal`, `held-bills-strip`, and updates to `cart-summary`). A new steering file documents the business rules.

The headline change from the original plan is the invoice ID format: transactions are identified by `INV-YYYYMMDD-NNN`, where `NNN` is a per-local-day sequence zero-padded to 3 digits and restarts at `001` each day, rather than a single global sequence starting at 1001. The `Transaction` type is locked to exactly the fields `id`, `timestamp`, `preset`, `orderType`, `tableNumber`, `items`, `totals`, `paymentParts`, `cashTendered`, `changeAmount`, `status`.

## Architecture

```
PosLayout
├── CartSummary
│   ├── OrderDiscountControl (new, inline in cart-summary or a small sub-component)
│   ├── Charge button → opens PaymentModal
│   └── Hold button → HeldBillsStore.addHeldBill
├── PaymentModal (new)
│   ├── payment line list (Cash | Card | QR Pay)
│   └── Confirm Payment → TransactionStore.addTransaction → ReceiptModal
├── ReceiptModal (new)
│   ├── Receipt view (print)
│   └── Kitchen Ticket view (fnb only, print)
└── HeldBillsStrip (new)
    └── per-preset list of held bills: Resume | Delete (with confirm)
```

Data flow for charge: `CartStore` (items, orderConfig incl. orderDiscount) → `computeTotals` → `PaymentModal` (payment lines) → on confirm, `TransactionStore.addTransaction(...)` builds the `Transaction` (assigning the `id` via the invoice-numbering logic) → `CartStore.clearAfterCheckout()` → `ReceiptModal` renders from the saved `Transaction`.

Data flow for hold: `CartStore` → `HeldBillsStore.addHeldBill(items, orderConfig, preset)` → `CartStore.clearAfterCheckout()`. Resume: `HeldBillsStore.removeHeldBill(id)` → `CartStore.loadFromHeldBill(items, orderConfig)`.

## Components and Interfaces

### Types (`src/types/pos.types.ts` additions, and new `src/types/transaction.types.ts`)

```ts
export type PaymentMethod = "Cash" | "Card" | "QR Pay"

export interface PaymentLine {
  method: PaymentMethod
  amount: number
  referenceCode?: string
}

export interface CartTotals {
  subtotal: number
  itemDiscountTotal: number
  netSubtotal: number
  orderDiscount: number
  discountedNet: number
  serviceCharge: number
  tax: number
  grandTotal: number
}

export interface Transaction {
  id: string // INV-YYYYMMDD-NNN
  timestamp: string // ISO 8601
  preset: "fnb" | "retail"
  orderType: "dine-in" | "takeaway"
  tableNumber?: number
  items: CartItem[]
  totals: CartTotals
  paymentParts: PaymentLine[]
  cashTendered: number
  changeAmount: number
  status: "PAID" | "VOIDED"
}

export interface HeldBill {
  id: string
  items: CartItem[]
  orderConfig: OrderConfig
  preset: "fnb" | "retail"
  createdAt: string
}
```

`OrderConfig` (existing, extended):

```ts
export interface OrderConfig {
  type: "dine-in" | "takeaway"
  tableNumber?: number
  orderDiscount?: DiscountSpec
}
```

### `computeTotals(items, preset, orderDiscount?)` (`cart-store.ts`, extended)

Pure function, order of operations fixed per Requirement 1:

1. `subtotal` = Σ unit price × qty
2. `itemDiscountTotal` = Σ per-item manual discount savings
3. `netSubtotal` = `subtotal - itemDiscountTotal`
4. `orderDiscount` = percent → `netSubtotal * value/100`; fixed → `min(value, netSubtotal)`; absent → `0`
5. `discountedNet` = `netSubtotal - orderDiscount`
6. `serviceCharge` = `fnb` ? `discountedNet * 0.05` : `0`
7. `tax` = `(discountedNet + serviceCharge) * 0.1`
8. `grandTotal` = `discountedNet + serviceCharge + tax`
9. Every monetary field is rounded half-up to 2 decimals before being returned.

### `InvoiceIdGenerator` (new helper in `src/lib/invoice-id.utils.ts`)

```ts
export function nextInvoiceId(
  date: Date,
  lastIdForSameDay: string | null
): string
```

- Formats `YYYYMMDD` from the local date.
- If `lastIdForSameDay` is `null` (no transaction yet today), returns `INV-{YYYYMMDD}-001`.
- Otherwise parses the `NNN` suffix of `lastIdForSameDay`, increments it, and zero-pads to 3 digits.
- `Transaction_Store` tracks `lastInvoiceId: string | null` and the local date it was issued for; when the current date differs from the stored date, the sequence is treated as absent (restarts at `001`).

### `useTransactionStore` (`src/store/transaction-store.ts`)

```ts
interface TransactionState {
  transactions: Transaction[]
  addTransaction: (input: NewTransactionInput) => Transaction
}
```

`addTransaction` computes `id` via `nextInvoiceId`, sets `status: "PAID"`, `cashTendered` (sum of `Cash` payment line amounts), `changeAmount`, appends to `transactions`, and returns the created `Transaction` for the caller to pass into `ReceiptModal`.

### `useHeldBillsStore` (`src/store/held-bills-store.ts`)

```ts
interface HeldBillsState {
  heldBills: HeldBill[]
  addHeldBill: (items: CartItem[], orderConfig: OrderConfig, preset: "fnb" | "retail") => HeldBill
  removeHeldBill: (id: string) => void
  getHeldBill: (id: string) => HeldBill | undefined
}
```

### `CartStore` additions

- `setOrderDiscount(spec: DiscountSpec): void` — validates percent in `[0,100]` or fixed `>= 0`; rejects out-of-range values, leaving the prior discount in place, and surfaces an error to `CartSummary`.
- `clearOrderDiscount(): void`
- `clearAfterCheckout(): void` — clears `items` and `orderConfig` (resetting `orderDiscount`) without touching `Catalog_Store` stock.
- `loadFromHeldBill(items, orderConfig): void` — replaces `items`/`orderConfig` without touching stock.
- `getTotals(preset)` passes `orderConfig.orderDiscount` into `computeTotals`.

### `PaymentModal`

Local state: `paymentLines: PaymentLine[]`. Derived: `totalPaid = Σ amount`, `remaining = max(0, grandTotal - totalPaid)`, `changeAmount = max(0, totalPaid - grandTotal)`. Validation: amount must be `> 0`; `Card + QR Pay` amounts must not exceed `grandTotal`; `referenceCode` capped at 32 characters. Confirm is enabled only when `totalPaid >= grandTotal` and no validation error is active.

### `ReceiptModal`

Renders from a `Transaction`. Two print targets (`Receipt` view, `Kitchen Ticket` view for `fnb`), each isolated for printing via a print-only CSS class so `window.print()` shows a single target.

### `HeldBillsStrip`

Filters `heldBills` by the active preset. Resume is blocked (with an inline message) when the cart is non-empty. Delete asks for confirmation before calling `removeHeldBill` and restoring stock via `Catalog_Store`.

## Data Models

See Types section above. `CartTotals` gains `itemDiscountTotal` (renamed for clarity from the former ad-hoc `discountTotal`), `orderDiscount`, and `discountedNet`, while keeping `subtotal`, `serviceCharge`, `tax`, `grandTotal` so existing call sites that read those fields are unaffected.

## Error Handling

- Invalid `orderDiscount` input (percent outside `0-100`, fixed `< 0`): rejected at the store boundary; `CartSummary` shows an inline error and keeps the previous discount.
- Invalid payment line amount (`<= 0` or non-numeric): rejected in `PaymentModal`; line is not appended, inline error shown.
- `Card + QR Pay` sum exceeding `grandTotal`: inline error, Confirm Payment disabled.
- Resume attempted with a non-empty cart: no mutation occurs; `HeldBillsStrip` shows a message asking the cashier to hold or complete the current bill.
- Delete without confirmation: no mutation occurs.

## Testing Strategy

Unit tests cover specific UI examples (Charge disabled on empty cart, Payment_Modal cancel keeps cart unchanged, retail omits kitchen ticket, simulated Card/QR approval without network calls) and edge cases (reference code at exactly 32 chars, zero-item receipt not reachable). Property-based tests (below) cover `computeTotals`, invoice numbering, payment totals, discount validation, receipt/kitchen-ticket content, and hold/resume stock conservation, each run with at least 100 iterations.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Totals pipeline order and fields

For any list of cart items, any preset (`fnb` or `retail`), and any optional order discount (absent, percent in `[0,100]`, or fixed `>= 0`), `computeTotals` SHALL produce a result where `netSubtotal = subtotal - itemDiscountTotal`, `orderDiscount` equals the percent or fixed/capped computation (or `0` when absent), `discountedNet = netSubtotal - orderDiscount`, `serviceCharge` equals `discountedNet * 0.05` for `fnb` and `0` for `retail`, `tax = (discountedNet + serviceCharge) * 0.1`, and `grandTotal = discountedNet + serviceCharge + tax`.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8**

### Property 2: Monetary rounding

For any monetary value produced anywhere in `computeTotals`, the value SHALL have at most 2 decimal places and SHALL equal the half-up rounding of the unrounded result to 2 decimals.

**Validates: Requirements 1.9**

### Property 3: Order discount validation

For any attempted order discount value, if it is a percent outside `[0, 100]` or a fixed amount below `0`, the Cart_Store SHALL reject it and leave the previously stored order discount (or its absence) unchanged; otherwise the Cart_Store SHALL store the new order discount, and clearing it SHALL remove it from the order configuration.

**Validates: Requirements 2.1, 2.3, 2.4, 2.5**

### Property 4: Payment totals and confirm gating

For any list of payment lines with positive amounts, the computed total paid SHALL equal the sum of all line amounts; the Confirm Payment button SHALL be enabled if and only if total paid is greater than or equal to the Grand_Total and the sum of Card and QR Pay amounts does not exceed the Grand_Total; and whenever total paid exceeds the Grand_Total, the change due SHALL equal total paid minus the Grand_Total.

**Validates: Requirements 4.2, 4.4, 4.5, 4.6, 4.9, 4.10**

### Property 5: Payment line amount validation

For any proposed payment line amount, the Payment_Modal SHALL append it to the payment list if and only if it is a positive number; non-positive or non-numeric amounts SHALL be rejected with an error and SHALL NOT change the payment list.

**Validates: Requirements 4.8**

### Property 6: Reference code length

For any Reference_Code string entered for a Card or QR Pay Payment_Line, the stored Reference_Code SHALL be at most 32 characters, and an empty Reference_Code SHALL be accepted.

**Validates: Requirements 5.2, 5.4, 5.5**

### Property 7: Invoice ID format and per-day sequence

For any sequence of transactions created in local-date order, each transaction's `id` SHALL match `INV-YYYYMMDD-NNN` with `YYYYMMDD` equal to its local creation date and `NNN` zero-padded to 3 digits; for any two consecutive transactions created on the same local date, the second `NNN` SHALL equal the first `NNN` plus 1; and for the first transaction created on a new local date, `NNN` SHALL be `001` regardless of the previous date's final sequence value.

**Validates: Requirements 6.2, 6.3**

### Property 8: Transaction field shape and status

For any completed payment, the saved Transaction SHALL contain exactly the fields `id`, `timestamp`, `preset`, `orderType`, `tableNumber`, `items`, `totals`, `paymentParts`, `cashTendered`, `changeAmount`, and `status`; `status` SHALL be `"PAID"`; `cashTendered` SHALL equal the sum of `Cash` payment line amounts; and `changeAmount` SHALL equal the change due computed at confirmation.

**Validates: Requirements 6.1, 6.4, 6.5**

### Property 9: Cart clears without stock restoration on checkout or hold

For any non-empty cart, completing a payment or activating Hold SHALL clear the cart's items and order configuration, and SHALL NOT change any product's stock in the Catalog_Store as a result of that clear.

**Validates: Requirements 6.6, 6.8, 9.4, 9.5**

### Property 10: Receipt content and ordering

For any completed Transaction, the rendered Receipt SHALL include the store name, Invoice_ID, date and time, and Preset; one line per item with name, quantity, unit price, and line total; a per-item discount line for each item that has an Item_Discount; a note line for each item that has a note; the subtotal, Item_Discount total, Order_Discount, Service_Charge (omitted for `retail`), Tax, and Grand_Total in that order; one line per Payment_Line with its method, amount, and Reference_Code when present; and total paid and change due — with every monetary value formatted with a dollar sign and exactly 2 decimal places.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.8, 7.11**

### Property 11: Kitchen ticket content and price omission

For any completed `fnb` Transaction, the rendered Kitchen_Ticket SHALL include, for each item, its name, quantity, and note; the order type; the table number when the order type is dine-in; the Invoice_ID; and the time; and the rendered text SHALL NOT contain any price or total value.

**Validates: Requirements 8.2, 8.3**

### Property 12: Held bill round trip and preset isolation

For any cart with at least one item, holding it then resuming it (with an empty cart) SHALL restore the same items and order configuration to the Cart_Store without changing any product's stock; and for any set of held bills across both presets, the Held_Bills_Strip SHALL display exactly the held bills whose preset matches the active preset.

**Validates: Requirements 9.3, 9.6, 10.1, 10.2, 10.3, 10.4, 10.5**

### Property 13: Held bill deletion restores stock

For any held bill and its reserved stock, confirming its deletion SHALL remove it from the Held_Bills_Store and SHALL restore each of its items' quantities to the Catalog_Store's stock; canceling the deletion confirmation SHALL leave the held bill and all stock unchanged.

**Validates: Requirements 10.7, 10.8, 10.9**

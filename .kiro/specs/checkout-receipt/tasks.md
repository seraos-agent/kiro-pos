# Implementation Plan: Checkout & Receipt

## Overview

Implementation language is TypeScript (`strict: true`) on Next.js App Router, Tailwind v4, shadcn/ui, and Zustand, as set by the project steering files. The plan builds bottom-up: steering file, types and utilities, cart-store changes, the two new stores, receipt and payment UI, CartSummary changes, the held-bills strip, wiring into `PosLayout`, and a final `npm run build`.

Scope guard: do not modify anything for the Chat or Shift pages. Do not hand-edit files in `src/components/ui/`. All UI labels come from constants, all amounts are USD, all new components and stores use named exports and kebab-case file names.

## Tasks

- [x] 1. Create the `pos-rules.md` steering file
  - Create `.kiro/steering/pos-rules.md` (match the format of the existing steering files in `.kiro/steering/`)
  - Document the totals order: Item_Discounts, Order_Discount on Net_Subtotal, Service_Charge 5% on Discounted_Net (F&B only), Tax 10% on Discounted_Net + Service_Charge, half-up rounding to 2 decimals
  - Document the stock rules: deducted on add to cart, reserved during hold, unchanged on resume, restored on cart reset and on held bill deletion, still deducted after payment
  - Document split payment, simulated Card and QR Pay (always approved), Reference_Code (optional, max 32 chars)
  - Document that the Kitchen_Ticket is produced for the F&B preset only, that the invoice ID format is `INV-YYYYMMDD-NNN` with a per-day sequence, that the currency is USD, and that the UI language is English
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [x] 2. Add shared types, constants, utilities, and UI state
  - [x] 2.1 Update `src/types/pos.types.ts`
    - Extend `OrderConfig` with optional `orderDiscount?: DiscountSpec`
    - Update `CartTotals` to: `subtotal`, `itemDiscountTotal` (renamed from `discountTotal`), `netSubtotal`, `orderDiscount`, `discountedNet`, `serviceCharge`, `tax`, `grandTotal`
    - _Requirements: 1.7, 11.1_

  - [x] 2.2 Create `src/types/transaction.types.ts`
    - Define `PaymentMethod` (`"Cash" | "Card" | "QR Pay"`), `PaymentLine`, `Transaction` (exactly the 11 fields from the design, with `status: "PAID" | "VOIDED"`), `HeldBill`, and `NewTransactionInput`
    - _Requirements: 6.1, 6.4, 12.3_

  - [x] 2.3 Create `src/lib/checkout-labels.utils.ts`
    - Export English label constants for the Payment_Modal, Receipt_Modal, kitchen ticket, held-bills strip, order discount control, Hold and Charge buttons, and all error and confirmation messages
    - _Requirements: 13.1, 13.2_

  - [x] 2.4 Create `src/lib/money.utils.ts` and `src/lib/invoice-id.utils.ts`
    - `roundHalfUp(value: number): number` rounds to 2 decimals, half-up, and guards against floating-point artifacts (for example 1.005)
    - `nextInvoiceId(date: Date, lastIdForSameDay: string | null): string` returns `INV-YYYYMMDD-NNN` using the local date, starting at `001` and incrementing the zero-padded suffix
    - Reuse the existing `formatPrice` in `src/lib/utils.ts` for USD display (do not duplicate it)
    - _Requirements: 1.9, 6.2, 6.3, 7.11, 13.3_

  - [x] 2.5 Add checkout UI state to `src/store/ui-store.ts`
    - Add `paymentOpen: boolean`, `receiptTransactionId: string | null`, and actions to open and close the Payment_Modal and to open and close the Receipt_Modal
    - Mount-once state lets `CartPanel` and `CartDrawer` both trigger the same modals rendered in `PosLayout`
    - _Requirements: 3.1, 3.5, 6.7, 6.9_

  - [x]* 2.6 Set up the test framework
    - Done: `vitest.config.mts` and `vitest.setup.ts` (in-memory `localStorage`), plus the `test` script.
    - Install `vitest` and `fast-check` as dev dependencies, add `vitest.config.ts` with the `@/` path alias, and add a `"test": "vitest --run"` script to `package.json`
    - _Requirements: 16.3_

- [x] 3. Update the cart store
  - [x] 3.1 Extend `computeTotals` in `src/store/cart-store.ts`
    - Signature: `computeTotals(items, preset, orderDiscount?)`
    - Pipeline: subtotal, `itemDiscountTotal`, `netSubtotal`, `orderDiscount` (percent = net × value / 100; fixed = min(value, net); absent = 0), `discountedNet`, `serviceCharge` (5% for `fnb`, 0 for `retail`), `tax` (10% of `discountedNet + serviceCharge`), `grandTotal`
    - Round every monetary field with `roundHalfUp`
    - Update `getTotals` to pass `orderConfig.orderDiscount`
    - In `src/components/pos/cart-summary.tsx`, change only the `discountTotal` reference to `itemDiscountTotal` so the project keeps compiling
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 11.6_

  - [x] 3.2 Add the new cart store actions
    - `setOrderDiscount(spec: DiscountSpec): boolean` validates percent in `[0, 100]` and fixed `>= 0`; on invalid input it leaves state unchanged and returns `false`
    - `clearOrderDiscount()`
    - `clearAfterCheckout()` clears `items` and resets `orderConfig` (including `orderDiscount`) without touching Catalog_Store stock
    - `loadFromHeldBill(items, orderConfig)` replaces `items` and `orderConfig` without touching stock
    - Keep the existing `reset` behavior (restores stock)
    - Make `reset` and `clearAfterCheckout` clear the `orderDiscount`
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 6.6, 9.4, 11.2, 11.3, 11.4, 11.5_

  - [x]* 3.3 Write property tests for `computeTotals`
    - Covered by `src/store/cart-totals.test.ts` and `src/lib/money.utils.test.ts`.
    - File: `src/store/__tests__/compute-totals.property.test.ts`
    - **Property 1: Totals pipeline order and fields**
    - **Property 2: Monetary rounding**
    - Include a unit test confirming that with no Order_Discount the existing fields match the previous formula
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9**

  - [ ]* 3.4 Write property test for order discount validation
    - File: `src/store/__tests__/order-discount.property.test.ts`
    - **Property 3: Order discount validation**
    - **Validates: Requirements 2.1, 2.3, 2.4, 2.5**

  - [x]* 3.5 Write property test for clearing the cart without stock restoration
    - Covered by `src/store/stock-flow.test.ts` (hold and checkout never restore stock).
    - File: `src/store/__tests__/clear-after-checkout.property.test.ts`
    - **Property 9: Cart clears without stock restoration on checkout or hold**
    - **Validates: Requirements 6.6, 6.8, 9.4, 9.5**

- [x] 4. Create the transaction and held-bills stores
  - [x] 4.1 Create `src/store/transaction-store.ts`
    - Export `useTransactionStore` with `transactions: Transaction[]` and `addTransaction(input: NewTransactionInput): Transaction`
    - Track the last issued invoice ID and its local date; compute `id` with `nextInvoiceId`, treating a date change as "no previous ID" so the sequence restarts at `001`
    - Set `status: "PAID"`, `cashTendered` = sum of Cash line amounts, `changeAmount` from the input, ISO `timestamp`; return the created Transaction
    - Do not touch Catalog_Store (stock stays deducted)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.8, 12.1, 12.4_

  - [x] 4.2 Create `src/store/held-bills-store.ts`
    - Export `useHeldBillsStore` with `heldBills`, `addHeldBill(items, orderConfig, preset)`, `removeHeldBill(id)`, and `getHeldBill(id)`
    - Assign a unique `id` and ISO `createdAt` on add; store copies of `items` and `orderConfig` (including `orderDiscount`)
    - Export a pure helper `filterHeldBillsByPreset(bills, preset)`
    - Add `discardHeldBill(id)`, which removes the bill and calls `restoreStock(productId, quantity)` on Catalog_Store for each item; `removeHeldBill` (used by resume) must not touch stock
    - _Requirements: 9.3, 9.5, 9.6, 10.4, 10.5, 10.8, 12.2, 12.4_

  - [x]* 4.3 Write property test for invoice IDs
    - Covered by `src/lib/invoice-id.utils.test.ts`.
    - File: `src/lib/__tests__/invoice-id.property.test.ts`
    - **Property 7: Invoice ID format and per-day sequence**
    - **Validates: Requirements 6.2, 6.3**

  - [ ]* 4.4 Write property test for Transaction shape
    - File: `src/store/__tests__/transaction-store.property.test.ts`
    - **Property 8: Transaction field shape and status**
    - **Validates: Requirements 6.1, 6.4, 6.5**

  - [ ]* 4.5 Write property test for hold and resume
    - File: `src/store/__tests__/held-bills-roundtrip.property.test.ts`
    - **Property 12: Held bill round trip and preset isolation**
    - **Validates: Requirements 9.3, 9.6, 10.1, 10.2, 10.3, 10.4, 10.5**

  - [x]* 4.6 Write property test for held bill deletion
    - Covered by `src/store/stock-flow.test.ts` (discarding a held bill restores its stock).
    - File: `src/store/__tests__/held-bills-discard.property.test.ts`
    - **Property 13: Held bill deletion restores stock**
    - **Validates: Requirements 10.7, 10.8, 10.9**

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Add the shadcn dialog component
  - Check whether `src/components/ui/dialog.tsx` exists; if missing, run `npx shadcn@latest add dialog` from the project root
  - Do not edit the generated file by hand
  - _Requirements: 14.1, 14.2_

- [x] 7. Build receipt and kitchen ticket UI
  - [x] 7.1 Create `src/lib/receipt.utils.ts`
    - `buildReceiptLines(transaction, storeName)` returns structured lines in this order: store name, Invoice_ID, date/time, preset, order type and table (F&B only), items (name, qty, unit price, line total, item discount line, note line), subtotal, item discount total, order discount, service charge (omitted for `retail`), tax, grand total, payment lines (method, amount, Reference_Code if present), total paid, change due
    - `buildKitchenTicketLines(transaction)` returns Invoice_ID, time, order type, table (dine-in), and per-item name, quantity, note, with no prices or totals
    - Format money with `formatPrice` (USD, `$` and 2 decimals) and take all text from `checkout-labels.utils.ts`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.11, 8.2, 8.3_

  - [ ]* 7.2 Write property test for receipt content
    - File: `src/lib/__tests__/receipt.property.test.ts`
    - **Property 10: Receipt content and ordering**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.8, 7.11**

  - [ ]* 7.3 Write property test for kitchen ticket content
    - File: `src/lib/__tests__/kitchen-ticket.property.test.ts`
    - **Property 11: Kitchen ticket content and price omission**
    - **Validates: Requirements 8.2, 8.3**

  - [x] 7.4 Create `src/components/pos/receipt-view.tsx` and `src/components/pos/kitchen-ticket.tsx`
    - `ReceiptView` renders the lines from `buildReceiptLines` in a 58mm-wide (about 220px) monospace layout using Tailwind classes only (no inline styles)
    - `KitchenTicket` renders the lines from `buildKitchenTicketLines`
    - Each root element carries a distinct print-target class and id for the print CSS
    - One named-export component per file; use theme tokens `bg-surface`, `bg-surface-alt`, `text-muted-foreground`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.8, 7.9, 8.1, 8.2, 8.3, 13.5_

  - [x] 7.5 Add print CSS to `src/app/globals.css`
    - Add an `@media print` block that hides everything except the element carrying the active print-target (a `data-print-target` attribute on the body or the print root), sets `@page` width to 58mm with zero margin, and forces black text on white
    - Verify the rules work in Light, OLED Dark, and Kiroween themes
    - _Requirements: 7.9, 7.10, 8.4, 13.6_

  - [x] 7.6 Create `src/components/pos/receipt-modal.tsx`
    - Use the shadcn `Dialog` from `@/components/ui/dialog`; read the Transaction by `receiptTransactionId` from `useTransactionStore`
    - Show `ReceiptView` and a Print button that sets the print target to the receipt and calls `window.print()`
    - For `fnb` only, show a Kitchen Ticket tab with `KitchenTicket` and a Print Kitchen Ticket button; hide both for `retail`
    - On close, call the ui-store close action so the cart shows empty and ready
    - Layout works from 360px to 1920px (scrollable body, max-width constraint)
    - _Requirements: 6.7, 6.9, 7.1, 7.10, 8.1, 8.4, 8.5, 13.4, 14.3_

- [x] 8. Build the payment modal
  - [x] 8.1 Create `src/lib/payment.utils.ts`
    - Pure helpers: `sumPaid(lines)`, `computeRemaining(grandTotal, lines)`, `computeChange(grandTotal, lines)`, `sumNonCash(lines)`, `validateAmount(raw: string): number | null` (positive finite only), `clampReferenceCode(raw: string): string` (max 32 chars), and `canConfirm(grandTotal, lines): boolean`
    - Use `roundHalfUp` so cent sums are exact
    - _Requirements: 4.2, 4.4, 4.5, 4.6, 4.8, 4.9, 4.10, 5.5_

  - [ ]* 8.2 Write property test for payment totals and confirm gating
    - File: `src/lib/__tests__/payment-totals.property.test.ts`
    - **Property 4: Payment totals and confirm gating**
    - **Validates: Requirements 4.2, 4.4, 4.5, 4.6, 4.9, 4.10**

  - [ ]* 8.3 Write property tests for amount validation and reference code length
    - File: `src/lib/__tests__/payment-validation.property.test.ts`
    - **Property 5: Payment line amount validation**
    - **Property 6: Reference code length**
    - Include a unit test for a Reference_Code of exactly 32 characters and for an empty Reference_Code
    - **Validates: Requirements 4.8, 5.2, 5.4, 5.5**

  - [x] 8.4 Create `src/components/pos/payment-modal.tsx`
    - Use the shadcn `Dialog`; open state comes from `ui-store` `paymentOpen`
    - Show the Grand_Total, a method selector (Cash, Card, QR Pay), an amount field, a "fill remaining" quick-amount action, an optional Reference_Code field for Card and QR Pay (max 32 chars), an Add button, and the payment line list with remove buttons
    - Show total paid, remaining, and change due; show inline errors for invalid amounts and for Card + QR Pay exceeding Grand_Total
    - Card and QR Pay are approved immediately with no network call
    - Confirm Payment is enabled only when `canConfirm` is true; on confirm call `useTransactionStore.addTransaction`, then `useCartStore.clearAfterCheckout()`, close the Payment_Modal, and open the Receipt_Modal for the new Transaction
    - Cancel closes the modal and leaves the cart unchanged
    - Use label constants and theme tokens; keep logic in `payment.utils.ts` (or a hook in `src/lib/hooks/use-payment-lines.ts` if the component gets complex)
    - _Requirements: 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 5.1, 5.2, 5.4, 5.5, 6.1, 6.6, 6.7, 13.4, 14.3_

- [x] 9. Update CartSummary
  - [x] 9.1 Modify `src/components/pos/cart-summary.tsx`
    - Add an order-discount control: type toggle (percent or fixed), value input, Apply and Clear actions; call `setOrderDiscount` and show an inline error when it returns `false`; call `clearOrderDiscount` on Clear
    - Update the fee rows to show Subtotal, item discount, order discount, Service (5%, F&B only), Tax (10%), and Grand Total, using `totals.orderDiscount`
    - Replace `handleCharge` and the toast (state, effect, and JSX) with an action that opens the Payment_Modal through `ui-store`; keep the Charge button disabled when the cart is empty
    - Add a Hold button, disabled when the cart is empty, that calls `useHeldBillsStore.addHeldBill(items, orderConfig, preset)` and then `useCartStore.clearAfterCheckout()`
    - Replace hardcoded strings with label constants
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 9.1, 9.2, 9.3, 9.4, 13.1, 13.2, 13.3_

- [x] 10. Build the held bills strip
  - [x] 10.1 Create `src/components/pos/held-bills-strip.tsx`
    - Read `heldBills` and filter with `filterHeldBillsByPreset` for the active preset; render nothing when the list is empty
    - Each entry shows item count, Grand_Total (via `computeTotals` with the bill's items, preset, and order discount), table number for F&B dine-in bills, and time held
    - Resume: if the cart has items, show the "hold or complete the current bill first" message and keep the bill; otherwise call `removeHeldBill(id)` then `loadFromHeldBill(items, orderConfig)`
    - Delete: show a confirmation step; on confirm call `discardHeldBill(id)`; on cancel leave the bill and stock unchanged
    - Horizontal scroll on small screens; theme tokens `bg-surface-alt`, `text-muted-foreground`, `bg-accent`
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 13.1, 13.2, 13.5_

- [x] 11. Wire everything into the POS layout
  - [x] 11.1 Modify `src/components/pos/pos-layout.tsx`
    - Render `HeldBillsStrip` above the product grid, inside the left column, below the search and category area
    - Mount `PaymentModal` and `ReceiptModal` once at the layout level so `CartPanel` and `CartDrawer` share them
    - Keep the existing preset-change effect (`syncPreset`, `reset`) unchanged
    - Do not modify any file for the Chat or Shift pages
    - _Requirements: 3.1, 6.7, 6.9, 10.1, 14.3, 16.1_

- [x] 12. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Run the production build and report the result
  - Run `npm run build` from the project root (a one-shot command, not a dev server)
  - Fix any type, lint, or compile errors in the files created or changed by this feature, then re-run until it passes
  - Confirm no `any`, `@ts-ignore`, or `@ts-nocheck` in new or changed files, and run `git status` to confirm nothing for the Chat or Shift pages and nothing in `src/components/ui/` besides the CLI-generated `dialog.tsx` changed
  - Report the final result (pass or fail, and any remaining errors) to the user
  - _Requirements: 14.2, 16.1, 16.2, 16.3, 16.4, 16.5_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP. The test framework (2.6) is also optional; skip the `*` test tasks together with it.
- Property tests should run at least 100 iterations each.
- `discardHeldBill` in `held-bills-store.ts` is an addition to the design's store interface so that deleting a held bill restores stock in one action, while `removeHeldBill` (used by resume) leaves stock alone.
- The existing `CartTotals.discountTotal` is renamed `itemDiscountTotal` per the design; task 3.1 updates the one existing call site in `cart-summary.tsx`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2.1", "2.3", "2.4", "2.5", "2.6"] },
    { "id": 1, "tasks": ["2.2", "3.1"] },
    { "id": 2, "tasks": ["3.2", "4.1", "4.2"] },
    { "id": 3, "tasks": ["3.3", "3.4", "3.5", "4.3", "4.4", "4.5", "4.6"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6", "7.1", "8.1"] },
    { "id": 6, "tasks": ["7.2", "7.3", "7.4", "7.5", "8.2", "8.3", "8.4"] },
    { "id": 7, "tasks": ["7.6", "9.1", "10.1"] },
    { "id": 8, "tasks": ["11.1"] },
    { "id": 9, "tasks": ["12"] },
    { "id": 10, "tasks": ["13"] }
  ]
}
```

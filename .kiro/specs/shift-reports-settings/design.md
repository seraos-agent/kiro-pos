# Design Document

## Overview

This design adds two new views (Shift & Reports, Settings) and two new preset routes (`/cafe`, `/retail`) to KIRO POS. It introduces one new Zustand store (`shift-store.ts`), one new modal component (`supervisor-pin-modal.tsx`), a shift feature folder (`src/components/shift/`), a settings feature folder (`src/components/settings/`), two small route files under `src/app/`, and extends `transaction-store.ts` with `voidTransactionById` and `app-shell.tsx` with an optional `initialPreset` prop.

No new npm packages are added. The PIN modal reuses `@radix-ui/react-dialog`, following the same pattern as `receipt-modal.tsx`. All money math reuses `roundHalfUp` from `src/lib/money.utils.ts`. All currency formatting reuses the existing `formatPrice` convention in `src/lib/utils.ts` extended for `tabular-nums` display at the component layer (the existing pattern in `cart-summary.tsx` / `receipt-view.tsx` applies the `tabular-nums` Tailwind class directly on the element, not inside the formatted string).

## Architecture

```
src/
├── app/
│   ├── cafe/page.tsx          # new — renders <AppShell initialPreset="fnb" />
│   └── retail/page.tsx        # new — renders <AppShell initialPreset="retail" />
├── components/
│   ├── layout/
│   │   ├── app-shell.tsx      # modified — optional initialPreset prop
│   │   └── main-content.tsx   # modified — route "shift"/"settings" to new views
│   ├── shift/                 # new
│   │   ├── shift-view.tsx
│   │   ├── open-shift-card.tsx
│   │   ├── active-shift-status.tsx
│   │   ├── cash-movement-modal.tsx
│   │   ├── close-shift-modal.tsx
│   │   ├── report-summary-cards.tsx
│   │   ├── report-filters.tsx
│   │   ├── transaction-list.tsx
│   │   ├── transaction-row.tsx
│   │   └── supervisor-pin-modal.tsx
│   └── settings/               # new
│       ├── settings-view.tsx
│       ├── skeleton-crew-blueprint-card.tsx
│       ├── appearance-section.tsx
│       └── demo-data-section.tsx
├── lib/
│   ├── shift.utils.ts          # new — pure calculations (Expected_Cash, Cash_Sales_Net, variance)
│   ├── report.utils.ts        # new — pure calculations (summary cards, filters, CSV)
│   └── shift-labels.utils.ts  # new — UI label constants for shift/settings/PIN modal
├── store/
│   └── shift-store.ts          # new
└── types/
    └── shift.types.ts          # new — Active_Shift, Cash_Movement, Closed_Shift
```

Data flow mirrors the existing cart/catalog pattern: Zustand stores hold state and persist via `zustand/middleware persist`; components read state with selector hooks; pure calculation functions live in `src/lib/*.utils.ts` so they can be unit- and property-tested independently of React.

## Components and Interfaces

### `src/types/shift.types.ts`

```ts
export interface CashMovement {
  id: string
  type: "in" | "out"
  amount: number
  reason: string
  timestamp: string // ISO 8601
}

export interface ActiveShift {
  id: string
  cashierName: string
  openedAt: string // ISO 8601
  openingFloat: number
  cashMovements: CashMovement[]
}

export interface ClosedShift {
  id: string
  cashierName: string
  openedAt: string
  closedAt: string // ISO 8601
  openingFloat: number
  cashMovements: CashMovement[]
  expectedCash: number
  countedCash: number
  variance: number
}
```

### `src/store/shift-store.ts`

```ts
interface ShiftState {
  activeShift: ActiveShift | null
  closedShifts: ClosedShift[]

  /** No-ops and returns false if a shift is already active. */
  openShift: (cashierName: string, openingFloat: number) => boolean
  /** No-ops and returns false if amount is not a finite number > 0, reason is blank, or there is no
   *  active shift. When type is "out" and expectedCash is provided, also no-ops and returns false
   *  if amount > expectedCash. When expectedCash is omitted, the cash-out ceiling is not checked. */
  addCashMovement: (
    type: "in" | "out",
    amount: number,
    reason: string,
    expectedCash?: number
  ) => boolean
  /** No-ops and returns null if there is no active shift, countedCash is negative or non-finite,
   *  or cashSalesNet is non-finite. */
  closeShift: (countedCash: number, cashSalesNet: number) => ClosedShift | null
  resetShiftData: () => void
}
```

- `openShift` and `addCashMovement` validate the same basic rules the UI validates (Requirements 1.3, 3.3, 3.4), so the store is safe to call directly without relying on the view layer.
- The cash-out-exceeds-Expected_Cash rule (3.5) is enforced primarily in the UI: `cash-movement-modal.tsx` receives the current `expectedCash` (computed by `shift-view.tsx` with `computeExpectedCash`) and shows the validation message before calling the store. The store does not compute Expected_Cash because it depends on `Transaction_Store` data. As a second line of defense, the caller passes that same `expectedCash` as the optional fourth argument of `addCashMovement`; when it is provided and `type === "out"`, the store rejects `amount > expectedCash`. When the argument is omitted, the store only validates `amount > 0`, a non-blank reason, and an active shift.
- `closeShift(countedCash, cashSalesNet)` takes `cashSalesNet` as a parameter (computed by the caller via `computeCashSalesNet(transactions, openedAt)` from `src/lib/shift.utils.ts`, which needs `Transaction_Store` data), keeping the store decoupled from `transaction-store`. The store computes `expectedCash = roundHalfUp(openingFloat + cashSalesNet + total cash in - total cash out)` from `activeShift.cashMovements` and `variance = roundHalfUp(countedCash - expectedCash)`. UI components may still display expected cash computed with `computeExpectedCash`.
- Persisted via `persist` with `name: "kiro-pos-shift"`, `skipHydration: true` (consistent with `catalog-store.ts` and `chat-store.ts`, rehydrated from `shift-view.tsx` on mount), partializing `{ activeShift, closedShifts }`.

### `src/lib/shift.utils.ts`

```ts
export function sumCashMovements(movements: CashMovement[], type: "in" | "out"): number
export function computeCashSalesNet(transactions: Transaction[], openedAt: string): number
export function computeExpectedCash(
  openingFloat: number,
  movements: CashMovement[],
  transactions: Transaction[],
  openedAt: string
): number
export function computeVariance(expectedCash: number, countedCash: number): number
export function validateOpeningFloat(raw: string): number | null
export function validateCashAmount(raw: string): number | null
```

- `computeCashSalesNet` sums `cashTendered - changeAmount` over transactions with `status === "PAID"` and `timestamp >= openedAt`.
- `computeExpectedCash` = `openingFloat + computeCashSalesNet(...) + sumCashMovements(movements, "in") - sumCashMovements(movements, "out")`.
- `validateOpeningFloat` / `validateCashAmount` reuse the same pattern as `payment.utils.ts`'s `validateAmount` (regex-based, returns `number | null`), with opening float allowing 0 and cash amount requiring `> 0`.

### `src/lib/report.utils.ts`

```ts
export interface ReportSummary {
  todaysRevenue: number
  transactionCount: number
  averageOrder: number
  voidedCount: number
}
export type PresetFilter = "all" | "fnb" | "retail"
export type StatusFilter = "all" | "PAID" | "VOIDED"

export function computeReportSummary(transactions: Transaction[]): ReportSummary
export function filterTransactions(
  transactions: Transaction[],
  presetFilter: PresetFilter,
  statusFilter: StatusFilter
): Transaction[]
export function sortByNewestFirst(transactions: Transaction[]): Transaction[]
export function distinctPaymentMethods(transaction: Transaction): PaymentMethod[]
export function escapeCsvField(field: string): string
export function transactionsToCsv(transactions: Transaction[]): string
export function downloadCsv(filename: string, csv: string): void // side-effecting, not unit-tested with PBT
```

`downloadCsv` is the only impure function in this module (creates a `Blob`, an anchor element, and triggers a click); `transactionsToCsv` builds the string content and is fully pure/testable.

### `src/store/transaction-store.ts` (extended)

```ts
interface TransactionState {
  // ...existing fields
  /** Sets the given transaction to VOIDED if it exists and is PAID, and, in the same call,
   *  restores stock to Catalog_Store (restoreStock per item). Returns the voided transaction,
   *  or null and leaves transactions and stock unchanged if the id is missing or the
   *  transaction is not PAID. */
  voidTransactionById: (id: string) => Transaction | null
}
```

Stock restoration lives entirely inside `voidTransactionById`, so it is atomic with the status change: the function first finds the PAID transaction (returning `null` before any mutation otherwise), then applies the status update with `set`, then calls `useCatalogStore.getState().restoreStock(item.productId, item.quantity)` for each item of the transaction. Because only a PAID transaction can reach the restore step, and a VOIDED transaction is rejected on any later call, stock cannot be restored twice for the same transaction. Callers (`SupervisorPinModal`, `Shift_View`) never call `restoreStock` themselves. `transaction-store.ts` imports `catalog-store.ts` and uses it only inside the action callback, the same circular-import-safe pattern `catalog-store.ts` already uses with `cart-store.ts`.

`voidLastTransaction` (used by chat-copilot void) is not changed by this feature and keeps its current behavior (it marks the last PAID transaction VOIDED and does not touch stock). `voidTransactionById` is new and used by the Supervisor PIN flow. Both share the same immutability pattern: map over the array, replace only the matched transaction.

### `src/components/shift/shift-view.tsx`

Top-level view mounted by `main-content.tsx` when `activeView === "shift"`. Responsibilities:
- Rehydrates `shift-store` on mount (`useShiftStore.persist.rehydrate()`), mirroring `pos-layout.tsx`'s catalog rehydration.
- Renders `OpenShiftCard` when `activeShift === null`, else `ActiveShiftStatus` + cash-in/out and close-shift triggers.
- Renders `ReportSummaryCards`, `ReportFilters`, `TransactionList` below the shift section (reports are always visible, independent of shift state).
- Owns `presetFilter` / `statusFilter` local state (`useState`), passed down to `ReportFilters` and used with `filterTransactions` to derive the visible list, csv export enablement, and empty-state rendering.
- Owns void flow state: `voidTargetId: string | null` passed to `SupervisorPinModal`. The modal calls `voidTransactionById(id)`, which restores stock itself; `Shift_View` does not call `restoreStock` and only clears `voidTargetId` when the modal closes.
- Passes `expectedCash` to `CashMovementModal` and `CloseShiftModal`.

### `src/components/shift/open-shift-card.tsx`

Controlled form with `cashierName` (default `"Alex"`) and `openingFloat` (default `"100.00"`) text state. On submit, validates via `validateOpeningFloat` and non-empty trimmed name; on success calls `useShiftStore.getState().openShift(name, float)`; on failure sets a local validation-message string rendered inline (same pattern as `payment-modal.tsx`'s `error` state).

### `src/components/shift/active-shift-status.tsx`

Pure presentational component receiving `activeShift: ActiveShift`, `cashIn: number`, `cashOut: number`, `expectedCash: number` as props (computed by the parent via `shift.utils.ts` from live `transaction-store` + `shift-store` state so the badge/figures update whenever either store changes — satisfying Requirement 2.3 without extra wiring, since React re-renders on any subscribed store change).

### `src/components/shift/cash-movement-modal.tsx`

Radix Dialog with a type segmented control (`in`/`out`), amount text input, reason text input. Validates amount via `validateCashAmount`, reason via non-blank check, and cash-out-exceeds-expected via `amount <= expectedCash` (prop passed in from `shift-view.tsx`). On success calls `useShiftStore.getState().addCashMovement(type, amount, reason, expectedCash)` and closes. If the store returns `false`, the modal shows a generic validation message and stays open.

### `src/components/shift/close-shift-modal.tsx`

Radix Dialog showing `expectedCash` (prop) and a counted-cash text input. Live-computes `computeVariance(expectedCash, countedCash)` as the user types (valid number only, else hides variance). On confirm, validates `countedCash >= 0`, then computes `cashSalesNet = computeCashSalesNet(transactions, openedAt)` and calls `useShiftStore.getState().closeShift(countedCash, cashSalesNet)`. The displayed `expectedCash` is still computed by the caller with `computeExpectedCash`.

### `src/components/shift/report-summary-cards.tsx`, `report-filters.tsx`, `transaction-list.tsx`, `transaction-row.tsx`

Presentational components consuming `ReportSummary`, filter state, and the filtered/sorted transaction array respectively. `transaction-row.tsx` renders `distinctPaymentMethods(transaction)` joined for display, a status badge, and conditionally a "Void" button (`transaction.status === "PAID"`) that calls a passed-in `onVoidRequest(id)` callback (opens the PIN modal) and a "Receipt" button calling `useUiStore.getState().openReceipt(transaction.id)` (reusing the existing `ReceiptModal`, already mounted in `pos-layout.tsx`; `shift-view.tsx` also mounts `<ReceiptModal />` so receipts work from the Shift view too).

### `src/components/shift/supervisor-pin-modal.tsx`

Radix Dialog (same structure as `receipt-modal.tsx`), with a PIN text input and the static hint text `"Demo PIN: 1234"` from `shift-labels.utils.ts`. Props: `open: boolean`, `transactionId: string | null`, `onClose: () => void`. On submit: if `pin === "1234"` calls `voidTransactionById(transactionId)`; a non-null result closes the dialog via `onClose`, a `null` result sets a local error message and keeps the dialog open. A wrong PIN sets a local error message and keeps the dialog open. Dismiss/cancel just calls `onClose` without touching any store. The modal never touches `Catalog_Store`; stock restoration happens inside `voidTransactionById`.

### `src/components/settings/*`

- `settings-view.tsx`: composes `SkeletonCrewBlueprintCard`, `AppearanceSection`, `DemoDataSection`.
- `skeleton-crew-blueprint-card.tsx`: static content card with two `<Link>`s (`next/link`) to `/cafe` and `/retail`, and two bullet lists (Café: Dine-In, Table, Kitchen Ticket; Retail: Barcode, SKU, Fast Checkout) — all text from `shift-labels.utils.ts`.
- `appearance-section.tsx`: three theme buttons and two preset buttons, each highlighting the currently selected value (`useUiStore((s) => s.theme)` / `.preset`), calling `setTheme` / `setPreset` on click.
- `demo-data-section.tsx`: a "Reset All Demo Data" button opening a confirmation Radix `AlertDialog`-style Dialog (built from `@radix-ui/react-dialog`, consistent with the rest of the app since `@radix-ui/react-alert-dialog` is not installed); on confirm calls a `resetDemoData()` helper (in `report.utils.ts` or a new tiny `demo-reset.utils.ts`) that:
  1. `useCatalogStore.setState({ allProducts: SEED_CATALOG.map(p => ({...p})), ... })` recomputing `products`/`categories` for the current preset.
  2. `useTransactionStore.setState({ transactions: [], lastInvoiceId: null })`.
  3. `useHeldBillsStore.setState({ heldBills: [] })`.
  4. `useCartStore.getState().reset()` (restores any cart-reserved stock first, then clears).
  5. `useChatStore.getState().clearChat()`.
  6. `useShiftStore.setState({ activeShift: null, closedShifts: [] })`.
  Theme and preset in `useUiStore` are left untouched (no call into `ui-store`). On cancel, no store call happens at all. On completion, a transient success message is shown (local component state, e.g. cleared after a few seconds).

### `src/components/layout/app-shell.tsx` (modified)

```ts
interface AppShellProps {
  initialPreset?: "fnb" | "retail"
}
export function AppShell({ initialPreset }: AppShellProps) {
  useEffect(() => {
    if (initialPreset) useUiStore.getState().setPreset(initialPreset)
  }, [initialPreset])
  // ...unchanged
}
```

The preset is synced after mount through an effect, not during the first render. This avoids a hydration mismatch, because the server render and the first client render both use the same persisted/default preset, and the route preset is applied right after. This matches how `pos-layout.tsx` already applies `syncPreset` on `preset` changes. `src/app/page.tsx` continues to render `<AppShell />` with no prop (Requirement 14.5).

### `src/app/cafe/page.tsx`, `src/app/retail/page.tsx`

```tsx
import { AppShell } from "@/components/layout/app-shell"
export default function CafePage() {
  return <AppShell initialPreset="fnb" />
}
```

(Retail page is the analogous `initialPreset="retail"`.)

### `src/components/layout/main-content.tsx` (modified)

Add two branches before the generic placeholder block:
```tsx
if (activeView === "shift") return <main className="flex-1 overflow-y-auto"><ShiftView /></main>
if (activeView === "settings") return <main className="flex-1 overflow-y-auto"><SettingsView /></main>
```
The existing placeholder block (`VIEW_META`, etc.) is removed once both views are wired, since no `ActiveView` value falls through to it anymore.

### `src/lib/shift-labels.utils.ts`

Holds every label constant for the Shift & Reports view, Settings view, and Supervisor PIN modal (Requirement 15.1), following the existing `checkout-labels.utils.ts` pattern (`export const X_LABELS = {...} as const`).

## Data Models

```
ActiveShift                       ClosedShift
├─ id: string                     ├─ id: string
├─ cashierName: string            ├─ cashierName: string
├─ openedAt: string (ISO)         ├─ openedAt: string (ISO)
├─ openingFloat: number           ├─ closedAt: string (ISO)
└─ cashMovements: CashMovement[]  ├─ openingFloat: number
                                  ├─ cashMovements: CashMovement[]
CashMovement                      ├─ expectedCash: number
├─ id: string                     ├─ countedCash: number
├─ type: "in" | "out"             └─ variance: number
├─ amount: number
├─ reason: string
└─ timestamp: string (ISO)
```

Relationship to existing models: `ActiveShift`/`ClosedShift` do not reference `Transaction` by id; `Cash_Sales_Net` is computed on demand by filtering the live `Transaction_Store` list by `timestamp >= openedAt`, so no duplication or sync problem arises between the two stores.

## Error Handling

- All store mutators (`openShift`, `addCashMovement`, `closeShift`, `voidTransactionById`) return a sentinel (`false`/`null`) on invalid input or invalid state instead of throwing, matching `voidLastTransaction`'s existing style. Callers in the view layer translate the sentinel into a validation message string.
- CSV export: `transactionsToCsv` never throws; `downloadCsv` is only invoked when the filtered list is non-empty (Requirement 8.4 disables the button, so the function is simply not called on empty input — no error path needed).
- Supervisor PIN modal: wrong PIN is a normal rejected branch (local error state), not an exception. `voidTransactionById` returning `null` (id not found or not PAID, Requirement 9.6) is surfaced as the same local error message so a stale/duplicate click cannot double-void or crash the UI.
- Demo data reset reads only from `SEED_CATALOG` (a static import, always valid), so no error path is needed on confirm; cancel is simply "do nothing."

## Testing Strategy

**Note on tooling**: the workspace has no test runner or property-based testing library installed (no `vitest`, `jest`, or `fast-check` in `package.json`), and Requirement 15.2 forbids adding new npm packages. The properties below are written as the formal specification for this feature's pure functions; they should be implemented once a test runner is approved, or validated manually against the acceptance criteria during review. All functions they target are pure (`shift.utils.ts`, `report.utils.ts`, store reducers) and framework-agnostic, so they can be exercised by any PBT library without further refactoring.

**Unit tests** (example-based) should cover: default field values in `OpenShiftCard`; static label/link presence in `SkeletonCrewBlueprintCard`; the four `ActiveView` branches in `main-content.tsx`; `CafePage`/`RetailPage` passing the correct `initialPreset`; PIN modal hint text and modal-close-on-success/cancel wiring; CSV download triggering (mocked DOM) with correct filename and blob content; confirmation-dialog-before-mutation sequencing in `DemoDataSection`.

**Property tests** should cover the properties below, each with ≥100 generated iterations.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Opening a shift with valid input creates it correctly

For any non-empty cashier name and any opening float ≥ 0, calling `openShift` on a store with no active shift SHALL result in an `ActiveShift` whose `cashierName`, `openingFloat` match the input, whose `cashMovements` is empty, whose `id` is unique, and whose `openedAt` is a valid ISO timestamp; the call SHALL return `true`.

**Validates: Requirements 1.2**

### Property 2: Opening a shift with invalid input is rejected

For any input where the cashier name is empty/whitespace-only OR the opening float is negative or not a finite number, calling `openShift` SHALL leave the store's `activeShift` unchanged (null or the prior active shift) and SHALL return `false`.

**Validates: Requirements 1.3**

### Property 3: A second open-shift call while one is active is a no-op

For any already-open `ActiveShift` and any arbitrary (valid or invalid) second-call arguments, calling `openShift` again SHALL leave the existing `ActiveShift` byte-for-byte unchanged and SHALL return `false`.

**Validates: Requirements 1.4**

### Property 4: Shift state round-trips through persistence

For any `ActiveShift`/`ClosedShift[]` state, serializing the persisted slice to JSON and parsing it back SHALL produce a value deeply equal to the original state.

**Validates: Requirements 1.5**

### Property 5: Expected Cash formula is correct for any transaction/movement history

For any opening float, any list of cash movements, and any list of transactions (mixed PAID/VOIDED status, mixed timestamps before/after `openedAt`), `computeExpectedCash` SHALL equal `openingFloat + sum((cashTendered - changeAmount) for PAID transactions with timestamp >= openedAt) + sum(in movements) - sum(out movements)`, and `computeExpectedCash` SHALL be unaffected by VOIDED transactions or transactions timestamped before `openedAt`.

**Validates: Requirements 2.2, 2.3, 4.5**

### Property 6: Money values always render with two decimals

For any finite numeric amount, the monetary formatting function SHALL return a string matching `/^-?\$\d+\.\d{2}$/`.

**Validates: Requirements 2.4**

### Property 7: A valid cash movement is appended correctly

For any Active_Shift, any type (`"in"` or `"out"`), any amount > 0, and any non-blank reason, and any `expectedCash` argument that is omitted or (if `type === "out"`) at least `amount`, calling `addCashMovement(type, amount, reason, expectedCash)` SHALL append exactly one new `CashMovement` to `cashMovements` whose `type`, `amount`, `reason` match the input and whose `id` is unique, leaving all prior movements unchanged, and SHALL return `true`.

**Validates: Requirements 3.2**

### Property 8: Invalid cash movement input is rejected

For any Active_Shift and any (type, amount, reason) where amount ≤ 0 or is not a finite number, OR reason is empty/whitespace-only, OR (type is `"out"` and an `expectedCash` argument is provided and amount exceeds it), calling `addCashMovement(type, amount, reason, expectedCash)` SHALL leave `cashMovements` unchanged and SHALL return `false`. At the UI level, for any amount greater than the current Expected_Cash with type `"out"`, `CashMovementModal` SHALL show a validation message and SHALL NOT call `addCashMovement`.

**Validates: Requirements 3.3, 3.4, 3.5**

### Property 9: Variance equals counted minus expected

For any expected cash value and any counted cash value ≥ 0, `computeVariance(expectedCash, countedCash)` SHALL equal `roundHalfUp(countedCash - expectedCash)`.

**Validates: Requirements 4.2**

### Property 10: Closing a shift with valid counted cash produces a correct record and clears the active shift

For any Active_Shift and any counted cash ≥ 0, calling `closeShift(countedCash, cashSalesNet)` SHALL return a `ClosedShift` whose `countedCash` matches the input, whose `expectedCash` equals `roundHalfUp(openingFloat + cashSalesNet + cash in - cash out)`, whose `variance` equals `roundHalfUp(countedCash - expectedCash)`, whose other fields are copied from the prior `ActiveShift`, SHALL append it to `closedShifts`, and SHALL set `activeShift` to `null`.

**Validates: Requirements 4.3**

### Property 11: Closing a shift with invalid counted cash is rejected

For any Active_Shift and any counted cash that is negative or not a finite number, calling `closeShift` SHALL return `null` and SHALL leave `activeShift` and `closedShifts` unchanged.

**Validates: Requirements 4.4**

### Property 12: Report summary figures are computed correctly from any transaction list

For any list of transactions with arbitrary timestamps, presets, and statuses, `computeReportSummary` SHALL return: `todaysRevenue` equal to the sum of `grandTotal` over PAID transactions whose local date equals today; `transactionCount` equal to the count of all transactions (any status) whose local date equals today; `voidedCount` equal to the count of VOIDED transactions whose local date equals today; and `averageOrder` equal to `roundHalfUp(todaysRevenue / count of today's PAID transactions)` when that count is greater than 0, or exactly `0` when it is 0.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6**

### Property 13: Filtering returns exactly the transactions matching both filters

For any list of transactions and any combination of `presetFilter` (`"all" | "fnb" | "retail"`) and `statusFilter` (`"all" | "PAID" | "VOIDED"`), `filterTransactions` SHALL return a list containing exactly the transactions for which (`presetFilter === "all"` or `transaction.preset === presetFilter`) AND (`statusFilter === "all"` or `transaction.status === statusFilter`), preserving relative order, with no omissions and no extras.

**Validates: Requirements 6.3**

### Property 14: Transaction rows always expose the required fields

For any transaction, rendering its row data SHALL include a non-empty Invoice ID, a formatted time, the transaction's preset, the full set of distinct payment methods used (via `distinctPaymentMethods`), the grand total, and a status badge value matching the transaction's status.

**Validates: Requirements 7.1, 7.2**

### Property 15: The transaction list is always sorted newest-first

For any list of transactions, `sortByNewestFirst` SHALL return a list containing the same elements (as a multiset) as the input, where for every adjacent pair `(a, b)` in the output, `a.timestamp >= b.timestamp`.

**Validates: Requirements 7.3**

### Property 16: The Void action is visible if and only if the transaction is PAID

For any transaction, the Void action SHALL be shown when `status === "PAID"` and SHALL be hidden when `status === "VOIDED"`.

**Validates: Requirements 7.5, 7.6**

### Property 17: CSV generation produces one header row plus one row per transaction with correct fields

For any list of transactions, `transactionsToCsv` SHALL return a string whose first line is the header and whose remaining line count equals the number of transactions, where each data row's fields (Invoice ID, timestamp, preset, payment methods, total, status) match the corresponding transaction in the same order as the input list.

**Validates: Requirements 8.2**

### Property 18: CSV field escaping round-trips correctly

For any string value, if it contains a comma, a double quote, or a line break, `escapeCsvField` SHALL return the value wrapped in double quotes with every embedded double quote doubled; for any such escaped field, parsing it back with a minimal CSV-field parser SHALL recover the original string exactly; for any string containing none of those characters, `escapeCsvField` SHALL return the value unchanged.

**Validates: Requirements 8.3**

### Property 19: CSV export is enabled exactly when the filtered list is non-empty

For any filtered transaction list, the Export CSV action SHALL be enabled if and only if the list's length is greater than 0.

**Validates: Requirements 8.4**

### Property 20: Voiding a transaction by id affects only that transaction

For any list of transactions and any id present in the list with status `"PAID"`, calling `voidTransactionById(id)` SHALL return a transaction equal to the original except `status === "VOIDED"`, SHALL update only that transaction's status within the store's `transactions` array, and SHALL leave every other transaction unchanged.

**Validates: Requirements 9.3**

### Property 21: Voiding restores stock exactly once for every item in the transaction

For any PAID transaction with an arbitrary non-empty list of `(productId, quantity)` items, and any prior Catalog_Store stock levels, a single call to `voidTransactionById(id)` SHALL (atomically with the status change) leave every affected product's stock equal to its prior stock plus the summed quantity of that product across the transaction's items, and every unrelated product's stock unchanged. A second call with the same id SHALL return `null` and SHALL leave stock unchanged, so stock is never restored twice.

**Validates: Requirements 9.4**

### Property 22: An incorrect PIN never voids a transaction

For any PAID transaction and any PIN string not equal to `"1234"`, submitting that PIN in the Supervisor_PIN_Modal SHALL NOT change the transaction's status, SHALL NOT change any product's stock, and SHALL display an error message.

**Validates: Requirements 9.5**

### Property 23: voidTransactionById is a safe no-op for invalid targets

For any list of transactions and any id that either does not exist in the list or belongs to a transaction whose status is not `"PAID"`, calling `voidTransactionById(id)` SHALL return `null` and SHALL leave the `transactions` array and all Catalog_Store stock values unchanged.

**Validates: Requirements 9.6**

### Property 24: Settings always indicates the exact current theme and preset

For any `(theme, preset)` pair held in UI_Store, rendering the Settings appearance section SHALL mark exactly the option matching `theme` as selected among the three theme options, and exactly the option matching `preset` as selected among the two preset options.

**Validates: Requirements 12.5**

### Property 25: Confirmed demo data reset restores and clears exactly the specified stores, and nothing else

For any prior state of Catalog_Store stock, Transaction_Store, Held_Bills_Store, Cart_Store, Chat_Store, and Shift_Store (active shift and closed shifts), and any prior `(theme, preset)` in UI_Store, confirming "Reset All Demo Data" SHALL result in: Catalog_Store stock exactly matching `SEED_CATALOG` stock values; `Transaction_Store.transactions` and `lastInvoiceId` cleared to their initial empty values; `Held_Bills_Store.heldBills` empty; `Cart_Store.items` empty; `Chat_Store.messages` and `proposals` empty; `Shift_Store.activeShift` null and `closedShifts` empty; and UI_Store's `theme` and `preset` unchanged from their prior values.

**Validates: Requirements 13.3, 13.4**

### Property 26: Cancelling the reset confirmation changes nothing

For any prior state of all seven stores (Catalog, Transaction, Held_Bills, Cart, Chat, Shift, UI), dismissing or cancelling the reset confirmation dialog SHALL leave every store's state identical (by deep equality) to its state immediately before the dialog was opened.

**Validates: Requirements 13.5**

### Property 27: AppShell's preset initialization matches the `initialPreset` prop contract

For any prior UI_Store preset value and any `initialPreset` value (`"fnb"`, `"retail"`, or omitted), after `AppShell` has mounted and its effects have run: if `initialPreset` was provided, UI_Store's `preset` SHALL equal `initialPreset`; if `initialPreset` was omitted, UI_Store's `preset` SHALL remain whatever it was before the render.

**Validates: Requirements 14.4, 14.5**

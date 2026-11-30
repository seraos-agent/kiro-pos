# Implementation Plan: Shift Reports Settings

## Overview

Implementation in TypeScript (`strict: true`, no `any`) on the existing Next.js App Router, Zustand, Tailwind, and `@radix-ui/react-dialog` stack. Work proceeds bottom-up: types, labels and pure utilities, then stores, then the Shift and Settings UI, then routing and AppShell wiring. The last task runs `npm run lint` and `npm run build` and reports the results.

The workspace has no test runner and no new npm packages are allowed (Requirement 15.2). The design's 27 correctness properties and the unit tests it lists are therefore not turned into tasks. Each task states how its output is checked against the acceptance criteria through type checking, lint, and build.

## Tasks

- [x] 1. Add shared types, label constants, and pure utilities
  - [x] 1.1 Create `src/types/shift.types.ts`
    - Define and export `CashMovement`, `ActiveShift`, and `ClosedShift` exactly as in the design
    - _Requirements: 1.2, 3.2, 4.3, 15.3_

  - [x] 1.2 Create `src/lib/shift-labels.utils.ts`
    - Export `as const` label objects for the Shift view, Settings view, and Supervisor PIN modal, following `checkout-labels.utils.ts`
    - Include: Open Shift card, "Shift Open" badge, Cash In / Out, Close Shift, the four report cards, filter options (All, Café & F&B, Retail, PAID, VOIDED), empty state, Export CSV, Receipt, Void, "Demo PIN: 1234", PIN error text, validation messages
    - Include: Skeleton Crew Blueprint text, "KIRO Café App" and "KIRO Retail App" link labels, Café modules (Dine-In, Table, Kitchen Ticket), Retail modules (Barcode, SKU, Fast Checkout), theme and preset option labels, Reset All Demo Data text, confirmation text, success message
    - Export a `DEMO_SUPERVISOR_PIN` constant (`"1234"`)
    - _Requirements: 1.1, 2.1, 3.3, 3.4, 3.5, 4.4, 5.1, 6.1, 6.2, 6.4, 7.4, 8.4, 9.2, 11.1, 11.2, 11.3, 11.4, 11.5, 12.1, 12.3, 13.1, 13.6, 15.1_

  - [x] 1.3 Create `src/lib/shift.utils.ts`
    - Implement `sumCashMovements`, `computeCashSalesNet` (PAID only, `timestamp >= openedAt`, `cashTendered - changeAmount`), `computeExpectedCash`, `computeVariance` (using `roundHalfUp`), `validateOpeningFloat` (allows 0), and `validateCashAmount` (requires > 0)
    - Follow the regex pattern of `validateAmount` in `src/lib/payment.utils.ts`
    - _Requirements: 1.3, 2.2, 2.3, 3.3, 4.2, 4.5_

  - [x] 1.4 Create `src/lib/report.utils.ts`
    - Implement `computeReportSummary` (local-date "today", `roundHalfUp` average, `0` when no PAID today), `filterTransactions`, `sortByNewestFirst`, `distinctPaymentMethods`, `escapeCsvField`, `transactionsToCsv` (header row plus one row per transaction), and `downloadCsv` (Blob and anchor)
    - Export the `ReportSummary`, `PresetFilter`, and `StatusFilter` types
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6, 6.3, 7.2, 7.3, 8.1, 8.2, 8.3_

- [x] 2. Implement and extend stores
  - [x] 2.1 Create `src/store/shift-store.ts`
    - Zustand store with `activeShift`, `closedShifts`, `openShift`, `addCashMovement`, `closeShift`, and `resetShiftData`
    - Mutators validate input and return `false`/`null` without changing state on invalid input
    - `closeShift(countedCash, cashSalesNet)` computes `expectedCash = roundHalfUp(openingFloat + cashSalesNet + total cash in - total cash out)` from `activeShift.cashMovements` and `variance = roundHalfUp(countedCash - expectedCash)`. It returns `null` without changes when there is no active shift, `countedCash` is negative or non-finite, or `cashSalesNet` is non-finite
    - `addCashMovement(type, amount, reason, expectedCash?)` validates amount > 0, a non-blank reason, and an active shift. When `type` is `"out"` and `expectedCash` is provided, it also rejects `amount > expectedCash`
    - `openShift` is a no-op while a shift is active
    - Persist with `name: "kiro-pos-shift"`, `skipHydration: true`, and `partialize` to `{ activeShift, closedShifts }`
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 3.2, 3.3, 3.4, 4.3, 4.4_

  - [x] 2.2 Extend `src/store/transaction-store.ts` with `voidTransactionById`
    - Add `voidTransactionById(id)` to the state interface and implementation
    - Set only the matching PAID transaction to VOIDED and return it
    - In the same action, call `useCatalogStore.getState().restoreStock(productId, quantity)` for each item of the voided transaction. Import `catalog-store` and use it only inside the action callback
    - Return `null` and leave transactions and stock unchanged when the id is missing or the transaction is not PAID, so stock is never restored twice
    - Leave `voidLastTransaction` unchanged
    - _Requirements: 9.3, 9.4, 9.6_

  - [x] 2.3 Create `src/lib/demo-reset.utils.ts` with `resetDemoData()`
    - Restore Catalog_Store stock from `SEED_CATALOG`, recomputing `products` and `categories` for the current preset
    - Clear transactions and `lastInvoiceId`, held bills, and chat via `clearChat()`
    - Call Cart_Store `reset()`
    - Reset the Shift_Store to no active shift and no closed shifts
    - Do not touch UI_Store theme or preset
    - Read the existing store files first to match the real state field names
    - _Requirements: 13.3, 13.4_

- [x] 3. Checkpoint - Foundations complete
  - Ensure `npx tsc --noEmit` and the editor diagnostics show no errors in the new files, ask the user if questions arise.

- [x] 4. Build Shift & Reports components
  - [x] 4.1 Create `src/components/shift/supervisor-pin-modal.tsx`
    - Radix Dialog modeled on `receipt-modal.tsx`, with props `open`, `transactionId`, and `onClose`
    - Show the "Demo PIN: 1234" hint from labels
    - A correct PIN calls `voidTransactionById` (which restores stock itself) and closes on a non-null result. The modal must not call `restoreStock`
    - A wrong PIN, or a `null` result, shows a local error and keeps the dialog open
    - Cancel and dismiss only call `onClose`
    - _Requirements: 9.1, 9.2, 9.3, 9.5, 9.7, 9.8, 15.1_

  - [x] 4.2 Create `open-shift-card.tsx` and `active-shift-status.tsx` in `src/components/shift/`
    - `open-shift-card`: name defaults to "Alex", float defaults to "100.00", validates with `validateOpeningFloat` and a non-empty trimmed name, shows an inline validation message, calls `openShift`
    - `active-shift-status`: presentational, shows the "Shift Open" badge, start time, cashier, opening float, cash in, cash out, and Expected_Cash
    - Both use `tabular-nums` on money values
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.4_

  - [x] 4.3 Create `src/components/shift/cash-movement-modal.tsx`
    - Radix Dialog with in/out selector, amount, and reason
    - Validate amount > 0, non-blank reason, and cash out ≤ the `expectedCash` prop (UI-level check)
    - On success call `addCashMovement(type, amount, reason, expectedCash)` and close. If the store returns `false`, show a validation message and stay open
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 4.4 Create `src/components/shift/close-shift-modal.tsx`
    - Radix Dialog showing `expectedCash` and a counted cash input
    - Show the live variance only while the input is a valid number ≥ 0
    - On confirm, reject invalid input with a message
    - On valid input compute `cashSalesNet` via `computeCashSalesNet(transactions, openedAt)` from `src/lib/shift.utils.ts`, call `closeShift(countedCash, cashSalesNet)`, and close
    - The modal may still display the expected cash computed by `computeExpectedCash`
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 4.5 Create report components in `src/components/shift/`
    - `report-summary-cards.tsx`: four cards (Today's Revenue, Transactions, Average Order, Voided)
    - `report-filters.tsx`: preset and status filters, both defaulting to All
    - `transaction-list.tsx`: renders rows or the empty state
    - `transaction-row.tsx`: Invoice ID, time, preset, distinct payment methods, total, status badge, "Receipt" button via `useUiStore.openReceipt`, and a "Void" button only when PAID
    - _Requirements: 5.1, 6.1, 6.2, 6.4, 7.1, 7.2, 7.4, 7.5, 7.6, 2.4_

  - [x] 4.6 Create `src/components/shift/shift-view.tsx`
    - Rehydrate `shift-store` on mount and render `OpenShiftCard` or `ActiveShiftStatus` with the Cash In / Out and Close Shift triggers
    - Derive cash in, cash out, and Expected_Cash from live store state (Expected_Cash via `computeExpectedCash`, for display and the cash-out check)
    - Compute `cashSalesNet` with `computeCashSalesNet(transactions, openedAt)` and pass it to the close flow, which calls `closeShift(countedCash, cashSalesNet)`
    - Render summary cards, filters, and the sorted and filtered list
    - Own filter state and wire the "Export CSV" button, disabled when the filtered list is empty
    - Own the void flow: open `SupervisorPinModal` for the selected transaction id and clear it on close. Do not restore stock here, since `voidTransactionById` does it
    - Mount `<ReceiptModal />`
    - Keep the layout free of horizontal overflow from 360px up
    - _Requirements: 1.1, 2.3, 4.5, 5.2, 5.3, 5.4, 5.5, 5.6, 6.3, 7.3, 7.4, 8.1, 8.4, 9.1, 9.4, 9.8, 10.1, 10.3, 10.4_

- [x] 5. Build Settings components
  - [x] 5.1 Create `src/components/settings/skeleton-crew-blueprint-card.tsx`
    - Static card describing one core engine with two presets
    - `next/link` links "KIRO Café App" to `/cafe` and "KIRO Retail App" to `/retail`
    - Café module list (Dine-In, Table, Kitchen Ticket) and Retail module list (Barcode, SKU, Fast Checkout)
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 5.2 Create `src/components/settings/appearance-section.tsx`
    - Three theme buttons and two preset buttons
    - Highlight the current values from `useUiStore`, and call `setTheme` and `setPreset` on click
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

  - [x] 5.3 Create `src/components/settings/demo-data-section.tsx`
    - "Reset All Demo Data" button opens a confirmation Radix Dialog before any change
    - Confirm calls `resetDemoData()` and shows a transient success message
    - Cancel changes nothing
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [x] 5.4 Create `src/components/settings/settings-view.tsx`
    - Compose the blueprint card, appearance section, and demo data section
    - Ensure no horizontal overflow from 360px up
    - _Requirements: 10.2, 10.3, 10.4, 11.1, 12.1, 13.1_

- [x] 6. Wire views and routes
  - [x] 6.1 Modify `src/components/layout/main-content.tsx`
    - Render `ShiftView` for `activeView === "shift"` and `SettingsView` for `"settings"` inside a scrollable `main`
    - Remove the now-unused placeholder block and `VIEW_META` if no longer referenced
    - _Requirements: 10.1, 10.2_

  - [x] 6.2 Modify `src/components/layout/app-shell.tsx`
    - Add optional `initialPreset?: "fnb" | "retail"` prop
    - Apply it after mount through `useUiStore.getState().setPreset` in a `useEffect` (not during render), to avoid a hydration mismatch
    - Leave the preset untouched when the prop is omitted
    - _Requirements: 14.3, 14.4, 14.5_

  - [x] 6.3 Create `src/app/cafe/page.tsx` and `src/app/retail/page.tsx`
    - Render `<AppShell initialPreset="fnb" />` and `<AppShell initialPreset="retail" />`, using default exports as page files require
    - Keep `src/app/page.tsx` unchanged
    - _Requirements: 14.1, 14.2, 14.5_

- [x] 7. Final validation - lint and build
  - [x] 7.1 Run `npm run lint`
    - Fix every error reported in files touched by this feature, then re-run until clean
    - Do not edit `src/components/ui/`
    - Report the final result (pass or fail, with any remaining messages)
    - _Requirements: 15.3, 15.4, 15.6_

  - [x] 7.2 Run `npm run build`
    - Fix any type or build errors, then re-run until it succeeds
    - Confirm `package.json` has no new dependencies
    - Report the final result (pass or fail, with any remaining messages, and that `/cafe` and `/retail` appear in the route output)
    - _Requirements: 14.1, 14.2, 15.2, 15.3, 15.5_

## Notes

- Property-based and unit test tasks are omitted. No test runner is installed and Requirement 15.2 forbids adding packages. The design's Correctness Properties stay as a specification for later use or manual review.
- Each task references the acceptance criteria it satisfies.
- Read the existing store files (`catalog-store.ts`, `cart-store.ts`, `chat-store.ts`, `held-bills-store.ts`, `transaction-store.ts`, `ui-store.ts`) before editing so field and action names match.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "1.4", "2.1", "2.2"] },
    { "id": 2, "tasks": ["2.3"] },
    { "id": 3, "tasks": ["3"] },
    { "id": 4, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "5.1", "5.2", "5.3"] },
    { "id": 5, "tasks": ["4.6", "5.4", "6.2", "6.3"] },
    { "id": 6, "tasks": ["6.1"] },
    { "id": 7, "tasks": ["7.1"] },
    { "id": 8, "tasks": ["7.2"] }
  ]
}
```

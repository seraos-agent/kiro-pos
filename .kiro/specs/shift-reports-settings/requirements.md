# Requirements Document

## Introduction

This feature adds the Shift & Reports view and the Settings view to KIRO POS, plus two preset-specific routes (`/cafe` and `/retail`). A cashier opens a shift with an opening float, records cash movements, and closes the shift by reconciling counted cash against expected cash. The Reports section summarizes transactions, exports them as CSV, reopens receipts, and voids PAID transactions after a supervisor PIN check. The Settings view documents the Skeleton Crew Blueprint, exposes theme and preset controls, and resets demo data.

All UI text is English, currency is USD, monetary values use `tabular-nums`, and UI labels come from constants. No new npm packages are added; the supervisor PIN modal uses the existing `@radix-ui/react-dialog` dependency. Lint and build must pass.

## Glossary

- **POS_App**: The KIRO POS web application.
- **Shift_Store**: The Zustand store in `src/store/shift-store.ts`, persisted to local storage, that holds the active shift and closed shifts.
- **Transaction_Store**: The existing Zustand store in `src/store/transaction-store.ts` that holds transactions.
- **Catalog_Store**: The existing Zustand store in `src/store/catalog-store.ts` that holds products and stock.
- **Held_Bills_Store**: The existing Zustand store that holds held bills.
- **Cart_Store**: The existing Zustand store that holds the current cart.
- **Chat_Store**: The existing Zustand store that holds chat history.
- **UI_Store**: The existing Zustand store that holds the theme, preset, and active view.
- **Shift_View**: The Shift & Reports page in `src/components/shift/`, shown when the active view is "shift".
- **Settings_View**: The Settings page in `src/components/settings/`, shown when the active view is "settings".
- **AppShell**: The root layout component containing the sidebar and main content.
- **Active_Shift**: The open shift with id, cashierName, openedAt, openingFloat, and cashMovements.
- **Cash_Movement**: A record with id, type (`in` or `out`), amount, reason, and timestamp.
- **Closed_Shift**: A completed shift record with expectedCash, countedCash, variance, and closedAt.
- **Cash_Sales_Net**: The sum, over PAID transactions with timestamp at or after the Active_Shift openedAt, of cash tendered minus change amount. VOIDED transactions are excluded.
- **Expected_Cash**: openingFloat + Cash_Sales_Net + total cash in − total cash out.
- **Variance**: countedCash − Expected_Cash.
- **Supervisor_PIN_Modal**: The dialog in `supervisor-pin-modal.tsx` that requests the supervisor PIN before a void.
- **Demo_PIN**: The fixed supervisor PIN `1234`.
- **Preset**: The business mode, `fnb` or `retail`.
- **Report_Filters**: The Preset filter (All, Café & F&B, Retail) and the status filter (All, PAID, VOIDED).
- **Seed_Catalog**: The initial catalog data in `src/lib/seed-catalog.ts`.
- **Receipt_Modal**: The existing modal that displays a transaction receipt.

## Requirements

### Requirement 1: Open Shift

**User Story:** As a cashier, I want to open a shift with an opening float, so that cash handling starts from a known amount.

#### Acceptance Criteria

1. WHILE no Active_Shift exists, THE Shift_View SHALL display an Open Shift card with a cashier name field defaulting to "Alex" and an opening float field defaulting to 100.00 USD.
2. WHEN the cashier submits the Open Shift card with a non-empty cashier name and an opening float of 0 or greater, THE Shift_Store SHALL create an Active_Shift with a unique id, the cashier name, the current time as openedAt, the opening float, and an empty cashMovements list.
3. IF the cashier name is empty or the opening float is negative or not a number, THEN THE Shift_View SHALL display a validation message and keep the Shift_Store unchanged.
4. WHILE an Active_Shift exists, THE Shift_Store SHALL reject a second openShift call and keep the existing Active_Shift unchanged.
5. THE Shift_Store SHALL persist the Active_Shift and Closed_Shift records across page reloads.

### Requirement 2: Active Shift Status

**User Story:** As a cashier, I want to see the state of my open shift, so that I know how much cash should be in the drawer.

#### Acceptance Criteria

1. WHILE an Active_Shift exists, THE Shift_View SHALL display a "Shift Open" badge, the shift start time, the cashier name, and the opening float.
2. WHILE an Active_Shift exists, THE Shift_View SHALL display the total cash in, the total cash out, and the Expected_Cash.
3. WHEN a PAID transaction is added, a transaction is voided, or a Cash_Movement is added, THE Shift_View SHALL update the displayed Expected_Cash.
4. THE Shift_View SHALL format every monetary value in USD with two decimals and `tabular-nums`.

### Requirement 3: Cash In and Out

**User Story:** As a cashier, I want to record cash in and cash out, so that drawer adjustments are tracked.

#### Acceptance Criteria

1. WHEN the cashier selects "Cash In / Out" during an Active_Shift, THE Shift_View SHALL open a modal with a type selector (in or out), an amount field, and a reason field.
2. WHEN the cashier submits a valid Cash_Movement, THE Shift_Store SHALL append a Cash_Movement with a unique id, the type, the amount, the reason, and the current time to the Active_Shift.
3. IF the amount is 0, negative, or not a number, THEN THE Shift_View SHALL display a validation message and keep the Shift_Store unchanged.
4. IF the reason is empty, THEN THE Shift_View SHALL display a validation message and keep the Shift_Store unchanged.
5. IF a cash out amount exceeds the current Expected_Cash, THEN THE Shift_View SHALL display a validation message and keep the Shift_Store unchanged. THE Shift_Store MAY also reject such a cash out when the caller passes the current Expected_Cash to addCashMovement.

### Requirement 4: Close Shift Reconciliation

**User Story:** As a cashier, I want to close my shift with a cash reconciliation, so that any difference is recorded.

#### Acceptance Criteria

1. WHEN the cashier selects "Close Shift" during an Active_Shift, THE Shift_View SHALL open a reconciliation modal showing the Expected_Cash and a counted cash field.
2. WHILE the counted cash field contains a valid number of 0 or greater, THE Shift_View SHALL display the Variance in the reconciliation modal.
3. WHEN the cashier confirms the close with a valid counted cash, THE Shift_Store SHALL add a Closed_Shift containing expectedCash, countedCash, variance, and closedAt, and SHALL clear the Active_Shift.
4. IF the counted cash is negative or not a number, THEN THE Shift_View SHALL display a validation message and keep the Active_Shift open.
5. THE Shift_View SHALL calculate the Cash_Sales_Net passed to closeShift from PAID transactions only, using cash tendered minus change amount.

### Requirement 5: Report Summary Cards

**User Story:** As a manager, I want summary cards for transactions, so that I can see daily performance.

#### Acceptance Criteria

1. THE Shift_View SHALL display four report cards: Today's Revenue, Transactions, Average Order, and Voided.
2. THE Shift_View SHALL calculate Today's Revenue as the sum of grand totals of PAID transactions whose local date is today.
3. THE Shift_View SHALL calculate Transactions as the count of today's transactions.
4. THE Shift_View SHALL calculate Average Order as Today's Revenue divided by the count of today's PAID transactions, rounded half-up to 2 decimals.
5. IF no PAID transaction exists today, THEN THE Shift_View SHALL display Average Order as $0.00.
6. THE Shift_View SHALL calculate Voided as the count of today's VOIDED transactions.

### Requirement 6: Report Filters

**User Story:** As a manager, I want to filter the transaction list, so that I can focus on a preset or status.

#### Acceptance Criteria

1. THE Shift_View SHALL provide a Preset filter with the options All, Café & F&B, and Retail, defaulting to All.
2. THE Shift_View SHALL provide a status filter with the options All, PAID, and VOIDED, defaulting to All.
3. WHEN the cashier changes either filter, THE Shift_View SHALL display only transactions matching both selected filters.
4. IF no transaction matches the filters, THEN THE Shift_View SHALL display an empty-state message.

### Requirement 7: Transaction List

**User Story:** As a manager, I want to see each transaction in a list, so that I can review sales.

#### Acceptance Criteria

1. THE Shift_View SHALL list each filtered transaction with Invoice ID, time, Preset, payment method, total, and a status badge.
2. WHEN a transaction has several payment parts, THE Shift_View SHALL display all distinct payment methods of that transaction.
3. THE Shift_View SHALL order the list with the newest transaction first.
4. WHEN the cashier selects "Receipt" on a transaction, THE Shift_View SHALL open the Receipt_Modal for that transaction.
5. WHILE a transaction has status PAID, THE Shift_View SHALL display a "Void" action for that transaction.
6. WHILE a transaction has status VOIDED, THE Shift_View SHALL hide the "Void" action for that transaction.

### Requirement 8: CSV Export

**User Story:** As a manager, I want to export the transaction list as CSV, so that I can analyze it elsewhere.

#### Acceptance Criteria

1. WHEN the cashier selects "Export CSV", THE Shift_View SHALL download a CSV file in the browser containing the currently filtered transactions.
2. THE Shift_View SHALL write a header row and one row per transaction with Invoice ID, timestamp, Preset, payment methods, total, and status.
3. WHEN a CSV field contains a comma, a double quote, or a line break, THE Shift_View SHALL enclose the field in double quotes and double each embedded double quote.
4. IF no transaction matches the filters, THEN THE Shift_View SHALL disable the "Export CSV" action.

### Requirement 9: Supervisor-Approved Void

**User Story:** As a supervisor, I want voids to require a PIN, so that only authorized staff can void sales.

#### Acceptance Criteria

1. WHEN the cashier selects "Void" on a PAID transaction, THE Shift_View SHALL open the Supervisor_PIN_Modal built with `@radix-ui/react-dialog`.
2. THE Supervisor_PIN_Modal SHALL display the hint "Demo PIN: 1234".
3. WHEN the entered PIN equals the Demo_PIN, THE Transaction_Store SHALL set the transaction status to VOIDED through `voidTransactionById(id)`.
4. WHEN voidTransactionById(id) voids a PAID transaction, THE Transaction_Store SHALL restore the stock of each item of that transaction to the Catalog_Store as part of the same operation as the status change, exactly once, and THE Shift_View and THE Supervisor_PIN_Modal SHALL NOT restore stock separately.
5. IF the entered PIN differs from the Demo_PIN, THEN THE Supervisor_PIN_Modal SHALL display an error message, keep the transaction PAID, and keep stock unchanged.
6. IF voidTransactionById(id) is called with the id of a transaction that is not PAID or does not exist, THEN THE Transaction_Store SHALL leave all transactions and stock unchanged and return null.
7. WHEN a void succeeds, THE Supervisor_PIN_Modal SHALL close.
8. WHEN the cashier cancels or dismisses the Supervisor_PIN_Modal, THE Shift_View SHALL keep the transaction PAID.

### Requirement 10: View Mounting and Theming

**User Story:** As a cashier, I want the shift and settings views reachable from the sidebar, so that I can navigate easily.

#### Acceptance Criteria

1. WHEN the active view is "shift", THE POS_App SHALL render the Shift_View in main content.
2. WHEN the active view is "settings", THE POS_App SHALL render the Settings_View in main content.
3. THE POS_App SHALL render the Shift_View and Settings_View correctly in the Light, OLED Dark, and Kiroween themes.
4. THE POS_App SHALL render both views without horizontal overflow at widths from 360px upward.

### Requirement 11: Skeleton Crew Blueprint

**User Story:** As a product owner, I want a Skeleton Crew Blueprint card, so that users understand the two preset apps built on one engine.

#### Acceptance Criteria

1. THE Settings_View SHALL display a Skeleton Crew Blueprint card describing one core engine with two presets.
2. THE Settings_View SHALL display a link labeled "KIRO Café App" that navigates to `/cafe`.
3. THE Settings_View SHALL display a link labeled "KIRO Retail App" that navigates to `/retail`.
4. THE Settings_View SHALL list the Café module differences Dine-In, Table, and Kitchen Ticket.
5. THE Settings_View SHALL list the Retail module differences Barcode, SKU, and Fast Checkout.

### Requirement 12: Appearance and Preferences

**User Story:** As a cashier, I want to choose a theme and preset in Settings, so that the app suits my environment.

#### Acceptance Criteria

1. THE Settings_View SHALL provide an Appearance & Preferences section with theme options Light, OLED Dark, and Kiroween.
2. WHEN the cashier selects a theme, THE UI_Store SHALL store the selected theme and THE POS_App SHALL apply it immediately.
3. THE Settings_View SHALL provide a preset picker with the options KIRO Café and KIRO Retail.
4. WHEN the cashier selects a preset, THE UI_Store SHALL store the selected preset and THE POS_App SHALL apply it immediately.
5. THE Settings_View SHALL indicate the currently selected theme and preset.

### Requirement 13: Demo Data Reset

**User Story:** As a demo presenter, I want to reset demo data, so that I can restart a demo from a clean state.

#### Acceptance Criteria

1. THE Settings_View SHALL display a Demo Data Control section with a "Reset All Demo Data" action.
2. WHEN the cashier selects "Reset All Demo Data", THE Settings_View SHALL display a confirmation dialog before any data changes.
3. WHEN the cashier confirms the reset, THE POS_App SHALL restore Catalog_Store stock to the Seed_Catalog values and SHALL clear the Transaction_Store, Held_Bills_Store, Cart_Store, Chat_Store, and Shift_Store (active shift and closed shifts).
4. WHEN the cashier confirms the reset, THE POS_App SHALL keep the selected theme and the selected preset unchanged.
5. WHEN the cashier cancels the confirmation dialog, THE POS_App SHALL keep all data unchanged.
6. WHEN the reset completes, THE Settings_View SHALL display a success message.

### Requirement 14: Preset Routes

**User Story:** As a user, I want dedicated Café and Retail routes, so that I can open each app directly.

#### Acceptance Criteria

1. THE POS_App SHALL provide a route `/cafe` that renders AppShell with the initial preset `fnb`.
2. THE POS_App SHALL provide a route `/retail` that renders AppShell with the initial preset `retail`.
3. THE AppShell SHALL accept an optional `initialPreset` prop.
4. WHERE the `initialPreset` prop is provided, THE AppShell SHALL set the UI_Store preset to that value after mount, through an effect, so that the server render and first client render match.
5. WHEN the route `/` is opened without an `initialPreset` prop, THE AppShell SHALL use the preset stored in the UI_Store.

### Requirement 15: Code Conventions

**User Story:** As a developer, I want the feature to follow project conventions, so that the code stays maintainable.

#### Acceptance Criteria

1. THE POS_App SHALL define every UI label of the Shift_View, Settings_View, and Supervisor_PIN_Modal as a constant, with no inline label strings in components.
2. THE POS_App SHALL implement the feature without adding any npm package to package.json.
3. THE POS_App SHALL implement the feature in TypeScript with `strict: true` and without the `any` type.
4. WHEN `npm run lint` is run, THE POS_App SHALL complete with no errors.
5. WHEN `npm run build` is run, THE POS_App SHALL complete with no errors.
6. THE POS_App SHALL keep the existing files in `src/components/ui/` unedited.

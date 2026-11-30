# Requirements Document

## Introduction

Stage 4 of KIRO POS adds checkout to the `/pos` screen. A cashier can apply an order-level discount, pay with one or more payment methods (split payment), view and print a 58mm receipt, and hold bills for later. In the F&B preset, the system also produces a kitchen ticket. All UI text is English and all amounts are in USD. The Chat and Shift pages remain unchanged, and `npm run build` must pass.

The feature extends the existing `cart-store.ts` (`computeTotals`, `OrderConfig`, `reset`), replaces the placeholder `handleCharge` toast in `cart-summary.tsx`, and adds a `transaction-store`, a `held-bills-store`, a `held-bills-strip`, a `payment-modal`, and a `receipt-modal`. A new steering file, `.kiro/steering/pos-rules.md`, records the checkout business rules.

## Glossary

- **POS_System**: The KIRO POS web application as a whole.
- **Cart_Store**: The Zustand store in `src/store/cart-store.ts` that holds cart items, order configuration, and totals computation.
- **Catalog_Store**: The Zustand store in `src/store/catalog-store.ts` that holds products and stock levels.
- **Transaction_Store**: The new Zustand store in `src/store/transaction-store.ts` that holds completed transactions.
- **Held_Bills_Store**: The new Zustand store in `src/store/held-bills-store.ts` that holds held bills.
- **Totals_Calculator**: The `computeTotals` function in `cart-store.ts`.
- **Cart_Summary**: The component in `cart-summary.tsx` that shows totals and the Charge button.
- **Payment_Modal**: The new dialog (`payment-modal.tsx`) where the cashier selects payment methods and amounts.
- **Receipt_Modal**: The new dialog (`receipt-modal.tsx`) that shows the 58mm receipt and, in F&B, the kitchen ticket.
- **Held_Bills_Strip**: The new component (`held-bills-strip.tsx`) that lists held bills on the `/pos` screen.
- **Held_Bill**: A saved snapshot of cart items and order configuration, with a unique identifier and a creation timestamp.
- **Transaction**: A completed sale record with the fields `id`, `timestamp`, `preset`, `orderType`, `tableNumber`, `items`, `totals`, `paymentParts`, `cashTendered`, `changeAmount`, and `status` (`"PAID" | "VOIDED"`).
- **Invoice_ID**: The Transaction `id`, in the format `INV-YYYYMMDD-NNN`, where `NNN` is a per-day sequence zero-padded to 3 digits.
- **Payment_Line**: One payment entry in a Transaction's `paymentParts`, with a method (Cash, Card, or QR Pay), an amount in USD, and an optional reference code.
- **Split_Payment**: A payment made of two or more Payment_Lines.
- **Item_Discount**: The existing per-item `manualDiscount` on a cart item.
- **Order_Discount**: A discount, either a percentage or a fixed USD amount, applied to the whole order.
- **Net_Subtotal**: The sum of line amounts after Item_Discounts.
- **Discounted_Net**: The Net_Subtotal minus the Order_Discount.
- **Service_Charge**: 5% of Discounted_Net, applied in the F&B preset only.
- **Tax**: 10% of the sum of Discounted_Net and Service_Charge.
- **Grand_Total**: Discounted_Net plus Service_Charge plus Tax.
- **Reference_Code**: An optional text entered by the cashier for a Card or QR Pay Payment_Line, such as an approval code.
- **Receipt**: A text document formatted for a 58mm thermal printer.
- **Kitchen_Ticket**: A printable ticket listing items, quantities, notes, order type, and table number for the kitchen, produced in the F&B preset only.
- **Preset**: The active business mode, either `fnb` or `retail`.
- **POS_Rules_File**: The steering file `.kiro/steering/pos-rules.md`.

## Requirements

### Requirement 1: Totals Calculation Order

**User Story:** As a cashier, I want discounts, service charge, and tax applied in a fixed order, so that every total is predictable and matches the receipt.

#### Acceptance Criteria

1. THE Totals_Calculator SHALL compute totals in this order: Item_Discounts, then Order_Discount on Net_Subtotal, then Service_Charge on Discounted_Net, then Tax on the sum of Discounted_Net and Service_Charge.
2. WHERE the Order_Discount type is percent, THE Totals_Calculator SHALL set the Order_Discount amount to Net_Subtotal multiplied by the percent value divided by 100.
3. WHERE the Order_Discount type is fixed, THE Totals_Calculator SHALL set the Order_Discount amount to the fixed USD value, capped at Net_Subtotal.
4. WHILE the Preset is `fnb`, THE Totals_Calculator SHALL set Service_Charge to 5% of Discounted_Net.
5. WHILE the Preset is `retail`, THE Totals_Calculator SHALL set Service_Charge to 0.
6. THE Totals_Calculator SHALL set Tax to 10% of the sum of Discounted_Net and Service_Charge.
7. THE Totals_Calculator SHALL return the Order_Discount amount as a field of the totals result in addition to the existing fields.
8. WHEN no Order_Discount is set, THE Totals_Calculator SHALL return the same values as before this feature for the existing totals fields.
9. THE Totals_Calculator SHALL round each monetary value to 2 decimal places using half-up rounding.

### Requirement 2: Order-Level Discount

**User Story:** As a cashier, I want to apply a percentage or fixed-amount discount to the whole order, so that I can honor promotions and manager approvals.

#### Acceptance Criteria

1. WHEN the cashier enters an Order_Discount value and selects a type of percent or fixed, THE Cart_Store SHALL store the Order_Discount in the order configuration.
2. WHEN the Order_Discount changes, THE Cart_Summary SHALL display the updated Order_Discount amount, Service_Charge, Tax, and Grand_Total.
3. IF the cashier enters a percent value below 0 or above 100, THEN THE Cart_Store SHALL reject the value and THE Cart_Summary SHALL display an error message.
4. IF the cashier enters a fixed value below 0, THEN THE Cart_Store SHALL reject the value and THE Cart_Summary SHALL display an error message.
5. WHEN the cashier clears the Order_Discount, THE Cart_Store SHALL remove the Order_Discount from the order configuration.
6. WHEN the Cart_Store resets after a completed payment or a hold, THE Cart_Store SHALL clear the Order_Discount.

### Requirement 3: Charge Action

**User Story:** As a cashier, I want the Charge button to open the payment dialog, so that I can complete a sale.

#### Acceptance Criteria

1. WHEN the cashier activates the Charge button and the cart contains at least one item, THE Cart_Summary SHALL open the Payment_Modal.
2. WHILE the cart is empty, THE Cart_Summary SHALL disable the Charge button.
3. THE Cart_Summary SHALL replace the placeholder `handleCharge` toast with the Payment_Modal flow.
4. THE Payment_Modal SHALL display the Grand_Total in USD.
5. WHEN the cashier cancels the Payment_Modal, THE POS_System SHALL close the Payment_Modal and keep the cart unchanged.

### Requirement 4: Payment Methods and Split Payment

**User Story:** As a cashier, I want to pay with cash, card, or QR Pay and split a bill across methods, so that I can serve customers who pay in different ways.

#### Acceptance Criteria

1. THE Payment_Modal SHALL offer the payment methods Cash, Card, and QR Pay.
2. WHEN the cashier adds a Payment_Line with a method and an amount greater than 0, THE Payment_Modal SHALL append the Payment_Line to the payment list.
3. WHEN the cashier removes a Payment_Line, THE Payment_Modal SHALL remove the Payment_Line from the payment list.
4. THE Payment_Modal SHALL display the total paid, the remaining balance, and the change due, each in USD.
5. WHILE the total paid is less than the Grand_Total, THE Payment_Modal SHALL disable the Confirm Payment button.
6. WHILE the total paid is greater than or equal to the Grand_Total, THE Payment_Modal SHALL enable the Confirm Payment button.
7. WHEN the cashier selects a quick-amount action for the remaining balance, THE Payment_Modal SHALL fill the amount field with the remaining balance.
8. IF the cashier enters an amount that is not a positive number, THEN THE Payment_Modal SHALL reject the Payment_Line and display an error message.
9. IF the sum of Card and QR Pay amounts exceeds the Grand_Total, THEN THE Payment_Modal SHALL display an error message and disable the Confirm Payment button.
10. WHEN the total paid exceeds the Grand_Total, THE Payment_Modal SHALL compute the change due as the total paid minus the Grand_Total, to be returned from the Cash amounts.

### Requirement 5: Simulated Card and QR Pay

**User Story:** As a cashier, I want Card and QR Pay to work without a real payment gateway, so that I can demonstrate and test the full checkout flow.

#### Acceptance Criteria

1. WHEN the cashier adds a Card or QR Pay Payment_Line, THE Payment_Modal SHALL treat the payment as approved without contacting an external service.
2. WHERE the cashier enters a Reference_Code for a Card or QR Pay Payment_Line, THE Payment_Modal SHALL store the Reference_Code in the Payment_Line.
3. WHERE a Payment_Line has a Reference_Code, THE Receipt_Modal SHALL print the Reference_Code on the Receipt line for that Payment_Line.
4. WHEN the cashier leaves the Reference_Code empty, THE Payment_Modal SHALL accept the Payment_Line.
5. THE Payment_Modal SHALL limit the Reference_Code to 32 characters.

### Requirement 6: Completing a Transaction

**User Story:** As a cashier, I want a confirmed payment to be recorded and the cart cleared, so that I can start the next sale.

#### Acceptance Criteria

1. WHEN the cashier confirms payment, THE Transaction_Store SHALL save a Transaction with exactly these fields: `id`, `timestamp`, `preset`, `orderType`, `tableNumber`, `items`, `totals`, `paymentParts`, `cashTendered`, `changeAmount`, and `status`.
2. WHEN the cashier confirms payment, THE Transaction_Store SHALL assign the Transaction an `id` in the format `INV-YYYYMMDD-NNN`, where `YYYYMMDD` is the local date of the Transaction and `NNN` is a sequence number zero-padded to 3 digits (for example `INV-20261129-001`).
3. THE Transaction_Store SHALL start the `NNN` sequence at 001 for the first Transaction of each local date, increase it by 1 for each further Transaction on that date, and restart it at 001 on the next date.
4. THE Transaction_Store SHALL set `status` to `PAID` for every Transaction created by confirming payment, and SHALL type `status` as `"PAID" | "VOIDED"`.
5. THE Transaction_Store SHALL store the Order_Discount amount in `totals`, the Payment_Lines in `paymentParts`, the sum of Cash Payment_Line amounts in `cashTendered`, and the change due in `changeAmount`.
6. WHEN the Transaction is saved, THE Cart_Store SHALL clear the cart items and order configuration without restoring stock to the Catalog_Store.
7. WHEN the Transaction is saved, THE POS_System SHALL close the Payment_Modal and open the Receipt_Modal for the new Transaction.
8. THE Transaction_Store SHALL keep the stock deducted for items in a completed Transaction.
9. WHEN the Receipt_Modal closes, THE POS_System SHALL display an empty cart ready for a new sale.

### Requirement 7: Receipt

**User Story:** As a cashier, I want a printable 58mm receipt, so that I can give the customer proof of purchase.

#### Acceptance Criteria

1. THE Receipt_Modal SHALL display the Receipt with the store name, Invoice_ID, date and time, and the Preset.
2. THE Receipt_Modal SHALL list each item with its name, quantity, unit price, and line total in USD.
3. WHERE an item has an Item_Discount, THE Receipt_Modal SHALL print the Item_Discount amount under that item.
4. WHERE an item has a note, THE Receipt_Modal SHALL print the note under that item.
5. THE Receipt_Modal SHALL print the subtotal, Item_Discount total, Order_Discount, Service_Charge, Tax, and Grand_Total in this order.
6. WHILE the Preset is `retail`, THE Receipt_Modal SHALL omit the Service_Charge line.
7. WHILE the Preset is `fnb`, THE Receipt_Modal SHALL print the order type and, for dine-in, the table number.
8. THE Receipt_Modal SHALL list each Payment_Line with its method and amount, followed by total paid and change due.
9. THE Receipt_Modal SHALL format the Receipt for a 58mm paper width.
10. WHEN the cashier activates the Print button, THE Receipt_Modal SHALL open the browser print dialog with only the Receipt visible.
11. THE Receipt_Modal SHALL format all monetary values as USD with a dollar sign and 2 decimal places.

### Requirement 8: Kitchen Ticket (F&B Only)

**User Story:** As a kitchen staff member, I want a ticket for each F&B order, so that I can prepare the items correctly.

#### Acceptance Criteria

1. WHILE the Preset is `fnb`, THE Receipt_Modal SHALL offer a Kitchen_Ticket view for the Transaction.
2. THE Kitchen_Ticket SHALL list each item name, quantity, and note, the order type, the table number for dine-in orders, the Invoice_ID, and the time.
3. THE Kitchen_Ticket SHALL omit all prices and totals.
4. WHEN the cashier activates the Print Kitchen Ticket button, THE Receipt_Modal SHALL open the browser print dialog with only the Kitchen_Ticket visible.
5. WHILE the Preset is `retail`, THE Receipt_Modal SHALL omit the Kitchen_Ticket view and the Print Kitchen Ticket button.

### Requirement 9: Hold Bill

**User Story:** As a cashier, I want to hold the current bill and serve another customer, so that I can resume the first bill later.

#### Acceptance Criteria

1. WHILE the cart contains at least one item, THE Cart_Summary SHALL enable a Hold button.
2. WHILE the cart is empty, THE Cart_Summary SHALL disable the Hold button.
3. WHEN the cashier activates the Hold button, THE Held_Bills_Store SHALL save a Held_Bill containing the cart items, order configuration including Order_Discount, Preset, and a timestamp.
4. WHEN the cashier activates the Hold button, THE Cart_Store SHALL clear the cart items and order configuration without restoring stock to the Catalog_Store.
5. WHILE a Held_Bill exists, THE Catalog_Store SHALL keep the stock of its items reserved.
6. THE Held_Bills_Store SHALL assign each Held_Bill a unique identifier.

### Requirement 10: Held Bills Strip

**User Story:** As a cashier, I want to see my held bills on the POS screen, so that I can resume or discard them quickly.

#### Acceptance Criteria

1. WHILE at least one Held_Bill exists for the active Preset, THE Held_Bills_Strip SHALL display one entry per Held_Bill showing the item count, the Grand_Total in USD, the table number for F&B dine-in bills, and the time held.
2. WHILE no Held_Bill exists for the active Preset, THE Held_Bills_Strip SHALL be hidden.
3. WHEN the cashier switches the Preset, THE Held_Bills_Strip SHALL show only Held_Bills created under the active Preset.
4. WHEN the cashier activates the Resume action on a Held_Bill and the cart is empty, THE Held_Bills_Store SHALL remove the Held_Bill and THE Cart_Store SHALL load its items and order configuration.
5. WHEN the cashier resumes a Held_Bill, THE Catalog_Store SHALL keep the stock unchanged.
6. IF the cashier activates the Resume action while the cart contains items, THEN THE Held_Bills_Strip SHALL display a message asking the cashier to hold or complete the current bill first, and THE Held_Bills_Store SHALL keep the Held_Bill.
7. WHEN the cashier activates the Delete action on a Held_Bill, THE Held_Bills_Strip SHALL ask for confirmation before deleting.
8. WHEN the cashier confirms deletion of a Held_Bill, THE Held_Bills_Store SHALL remove the Held_Bill and THE Catalog_Store SHALL restore the stock for each item in the Held_Bill.
9. WHEN the cashier cancels the deletion confirmation, THE Held_Bills_Strip SHALL keep the Held_Bill and the stock unchanged.

### Requirement 11: Cart Store Updates

**User Story:** As a developer, I want the cart store to support checkout, so that UI components share one source of truth.

#### Acceptance Criteria

1. THE Cart_Store SHALL extend `OrderConfig` with an optional Order_Discount of type `DiscountSpec`.
2. THE Cart_Store SHALL provide an action to set the Order_Discount and an action to clear the Order_Discount.
3. THE Cart_Store SHALL provide an action to clear the cart without restoring stock, for use after payment or hold.
4. THE Cart_Store SHALL provide an action to load items and an order configuration from a Held_Bill without changing stock.
5. THE Cart_Store SHALL keep the existing `reset` action restoring stock to the Catalog_Store.
6. THE Cart_Store SHALL pass the Order_Discount to the Totals_Calculator when computing totals.

### Requirement 12: Transaction and Held Bills Stores

**User Story:** As a developer, I want separate stores for transactions and held bills, so that each domain has a clear owner.

#### Acceptance Criteria

1. THE Transaction_Store SHALL be located in `src/store/transaction-store.ts` and expose the list of Transactions and an action to add a Transaction.
2. THE Held_Bills_Store SHALL be located in `src/store/held-bills-store.ts` and expose the list of Held_Bills and actions to add, remove, and get a Held_Bill.
3. THE POS_System SHALL define the Transaction, Payment_Line, and Held_Bill types in a `*.types.ts` file under `src/types/`.
4. THE Transaction_Store and Held_Bills_Store SHALL use TypeScript interfaces for state and actions.

### Requirement 13: UI Text, Currency, and Responsiveness

**User Story:** As a product owner, I want consistent English text and USD currency, so that the app is ready for later localization.

#### Acceptance Criteria

1. THE POS_System SHALL display all new UI labels in English.
2. THE POS_System SHALL define all new UI label strings as constants and not as inline literals in components.
3. THE POS_System SHALL display all monetary values in USD with a dollar sign and 2 decimal places.
4. THE Payment_Modal and Receipt_Modal SHALL remain usable at viewport widths from 360px to 1920px.
5. THE POS_System SHALL use existing theme tokens `bg-surface`, `bg-surface-alt`, `text-success`, `text-muted-foreground`, and `bg-accent` for new components.
6. THE POS_System SHALL work in the Light, OLED Dark, and Kiroween themes.

### Requirement 14: Dialog Component

**User Story:** As a developer, I want modals built on a standard dialog component, so that behavior and accessibility are consistent.

#### Acceptance Criteria

1. WHERE the `dialog` component is missing from `src/components/ui/`, THE POS_System SHALL add the `dialog` component using the shadcn/ui CLI.
2. THE POS_System SHALL leave all files in `src/components/ui/` unedited by hand.
3. THE Payment_Modal and Receipt_Modal SHALL use the shadcn/ui dialog component.

### Requirement 15: pos-rules Steering File

**User Story:** As a developer, I want checkout business rules documented in a steering file, so that future work follows the same rules.

#### Acceptance Criteria

1. THE POS_System SHALL include the POS_Rules_File at `.kiro/steering/pos-rules.md`.
2. THE POS_Rules_File SHALL document the totals calculation order from Requirement 1, including the service charge rate of 5% for F&B only and the tax rate of 10%.
3. THE POS_Rules_File SHALL document the stock rules: stock is deducted on add to cart, stays reserved during hold, is unchanged on resume, is restored on cart reset and on held bill deletion, and stays deducted after payment.
4. THE POS_Rules_File SHALL document the split payment, simulated Card and QR Pay, and Reference_Code rules.
5. THE POS_Rules_File SHALL document that the Kitchen_Ticket is produced for the F&B Preset only.
6. THE POS_Rules_File SHALL document that the currency is USD and the UI language is English.

### Requirement 16: Scope and Build Integrity

**User Story:** As a maintainer, I want this feature to stay within its scope and keep the project buildable, so that other areas are not affected.

#### Acceptance Criteria

1. THE POS_System SHALL leave the Chat page and the Shift page unchanged by this feature.
2. WHEN `npm run build` runs after this feature is implemented, THE POS_System SHALL complete the build with no errors.
3. THE POS_System SHALL compile all new and changed files under TypeScript `strict: true` without `any`, `@ts-ignore`, or `@ts-nocheck`.
4. THE POS_System SHALL use named exports for all new components and stores.
5. THE POS_System SHALL name new files in kebab-case and place them in the folders defined by the project structure steering.

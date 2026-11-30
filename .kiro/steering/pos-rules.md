---
inclusion: fileMatch
fileMatchPattern: ["src/components/pos/**", "src/store/**"]
---

# POS Checkout Rules

## Display
- All prices and amounts use `tabular-nums` (Tailwind class) so digits align.
- Currency is USD. The UI language is English. Labels come from constants, not inline strings.

## Store Names (constants)
- `fnb`: "KIRO Café"
- `retail`: "KIRO Retail"

## Totals Calculation Order
1. Item discounts are applied per line, giving the Net_Subtotal.
2. The order discount is applied on the Net_Subtotal, giving the Discounted_Net.
3. Service charge is 5% of the Discounted_Net. It applies to the `fnb` preset only; `retail` has none.
4. Tax is 10% of (Discounted_Net + Service_Charge).
5. Grand total = Discounted_Net + Service_Charge + Tax.
6. Every monetary result is rounded half-up to 2 decimals.

Discount always comes before service charge and tax.

## Stock Rules
- Stock is deducted when an item is added to the cart.
- Clear/Cancel cart restores the stock of its items.
- Complete Checkout (payment) keeps the stock deducted.
- Hold reserves stock: the held items stay deducted.
- Resume leaves stock unchanged.
- Discarding (deleting) a held bill restores its stock.

## Payment
- Split payment: a bill can be paid with several payment methods that together cover the grand total.
- Card and QR Pay are simulated and always approved.
- Reference_Code is optional, with a maximum of 32 characters.

## Kitchen Ticket
- Produced for the `fnb` preset only. Never for `retail`.

## Invoice ID
- Format: `INV-YYYYMMDD-NNN`.
- `NNN` is a per-day sequence (zero-padded, restarts each day).

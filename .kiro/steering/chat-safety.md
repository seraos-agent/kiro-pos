---
inclusion: fileMatch
fileMatchPattern: ["src/components/chat/**", "src/lib/chat/**"]
---

# Chat Copilot Safety Rules

These rules keep the approval flow of Chat-to-POS intact. They apply to every change in `src/components/chat/` and `src/lib/chat/`.

## Direct actions (no approval)
- Read actions may execute directly: stock check, product search, cart contents, sales summary, preset switch, theme switch.
- Add-to-cart actions may execute directly: add, remove, set quantity, and hold bill. They report the outcome with a Result Card.

## Sensitive actions (approval required)
These four actions MUST go through a Proposal Card with Approve and Reject buttons, decided by the cashier, before anything changes:
- Order discount of any amount (any percent or any USD value)
- Checkout / pay
- Clear cart
- Void transaction

Rules:
- A typed message only creates a `PENDING` Proposal Card. It never executes a sensitive action.
- Sensitive actions execute only from `approveProposal` in `src/store/chat-store.ts`. Never call `setOrderDiscount`, the checkout/transaction creation, `clearCart`/reset, or `voidLastTransaction` from the command engine, a component, or any other code path in chat.
- The command engine stays pure. It returns an Intent and never reads or writes a store.
- On Approve, re-validate against current cart and transaction data before executing.
- Reject sets the status to `REJECTED` and executes nothing.
- A `PENDING` proposal found at rehydration becomes `REJECTED` with `expired: true`.
- Approved and rejected cards hide the buttons and show the status as text.

## Cases with no card
Reply with a plain chat message and do NOT create a Proposal Card when:
- Void is requested and there is no transaction to void.
- Clear cart is requested and the cart is empty.
- Checkout is requested and the cart is empty, a cash tendered amount is missing, or the tendered amount is below the grand total.

## Approve outcomes
- Approving a void restores the item stock of the voided transaction to `catalog-store`.
- Approving a clear cart resets the cart so stock is restored.
- Approving a checkout creates the transaction, clears the cart, keeps stock deducted, and replies with the invoice ID (`INV-YYYYMMDD-NNN`).
- A failed approve (for example `setOrderDiscount` returns `false`, or re-validation fails) marks the proposal as failed (`REJECTED`) with a clear error message in chat. It must not throw, and the action must not be partially applied.

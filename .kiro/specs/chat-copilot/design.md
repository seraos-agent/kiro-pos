# Design Document

## Overview

Chat Copilot adds a local, offline Chat-to-POS feature on top of the existing KIRO POS stores. A cashier types free-text English commands. A pure, synchronous **Command_Engine** (`src/lib/chat/pos-command-engine.ts`) parses the message into a typed **Intent** and, for read/add-type intents, a resolution against the current catalog/cart. A new **Chat_Store** (`src/store/chat-store.ts`) owns chat history and Proposal_Cards, and is the *only* place that calls the other stores' mutating actions. Two UI entry points — the full `Chat_View` page and the `Quick_Chat_Drawer` beside the register — both render from the same `useChatStore`.

The four Sensitive_Actions (order discount, checkout/pay, clear cart, void last transaction) always go through a PENDING `Proposal_Card`; every other recognized command executes immediately as a `Direct_Action`.

No network calls, no API keys, no edits to `src/components/ui/`, no changes to Shift & Reports files.

## Architecture

```
┌─────────────────────────────┐     ┌──────────────────────────────┐
│   src/components/chat/      │     │   src/app (main-content.tsx)  │
│  chat-view.tsx               │◄───►│   mounts ChatView on "chat"   │
│  quick-chat-drawer.tsx       │     └──────────────────────────────┘
│  message-bubble.tsx          │     ┌──────────────────────────────┐
│  chat-input.tsx               │◄───►│  pos-layout.tsx                │
│  proposal-card.tsx            │     │  Copilot_Button opens drawer   │
│  result-card.tsx              │     └──────────────────────────────┘
│  choice-chips.tsx             │
│  example-chips.tsx            │
└───────────────┬──────────────┘
                │ reads/dispatches
                ▼
┌─────────────────────────────┐
│  src/store/chat-store.ts     │  Chat_Store (persisted)
│  - messages, proposals        │
│  - submitMessage()            │──┐ calls Command_Engine (pure)
│  - approveProposal()          │  │
│  - rejectProposal()           │  │ executes side effects on:
│  - selectChoice()              │  ▼
└───────────────┬──────────────┘  useCartStore / useCatalogStore /
                │                  useHeldBillsStore / useTransactionStore /
                │                  useUiStore
                ▼
┌─────────────────────────────┐
│ src/lib/chat/                │
│  pos-command-engine.ts        │  pure parse(text, snapshot) → ParseResult
│  intent.types.ts (in types/)  │
│  fuzzy-match.utils.ts          │  Match_Confidence scoring
│  chat-labels.utils.ts          │  UI_Labels constants
│  result-card.builders.ts       │  pure builders for Result_Card data
└─────────────────────────────┘
```

**Separation of concerns:**
- The Command_Engine never touches a store. It receives a **read-only snapshot** (catalog products for the active preset, cart items/orderConfig, held bills, transactions, ui state) as plain data and returns a `ParseResult` (Intent + any Choice_Chips/errors). It is a pure function, trivially unit- and property-testable.
- The Chat_Store is the single orchestrator: it builds the snapshot, calls the engine, and — for Direct_Actions — immediately applies the resulting effect to the real stores; for Sensitive_Actions it only stores a Proposal_Card. Execution of a Sensitive_Action happens **exclusively** inside `approveProposal()`.

## Components and Interfaces

### Types (`src/types/chat.types.ts`)

```typescript
export type ChatRole = "cashier" | "assistant"

export type ProposalStatus = "PENDING" | "APPROVED" | "REJECTED"

export type ProposalKind = "order-discount" | "checkout" | "clear-cart" | "void-transaction"

export interface ProposalParams {
  // order-discount
  discount?: { type: "percent" | "fixed"; value: number }
  // checkout
  method?: "Cash" | "Card" | "QR Pay"
  tendered?: number
  changeDue?: number
  grandTotal?: number
  // void-transaction
  transactionId?: string
}

export interface ProposalCard {
  id: string
  kind: ProposalKind
  title: string
  params: ProposalParams
  status: ProposalStatus
  expired: boolean
  createdAt: string
}

export interface ChoiceOption {
  id: string // productId or variantId
  label: string
  confidence: number
}

export interface ChoicePrompt {
  id: string
  options: ChoiceOption[]
  resolved: boolean
  // continuation data needed to re-run the original command once a choice is made
  pendingCommand: string
  pendingKind: "product" | "variant"
}

export interface ResultCardData {
  kind:
    | "items-added" | "item-removed" | "quantity-set" | "stock-check"
    | "product-search" | "sales-summary" | "cart-contents" | "hold-confirmed"
    | "preset-switched" | "theme-switched" | "checkout-confirmed"
    | "discount-applied" | "cart-cleared" | "transaction-voided"
  lines: string[]
  grandTotal?: number
}

export interface ChatMessage {
  id: string
  role: ChatRole
  text: string
  createdAt: string
  resultCard?: ResultCardData
  proposalId?: string
  choicePrompt?: ChoicePrompt
}
```

### Intent Types (`src/lib/chat/intent.types.ts`)

```typescript
export type Intent =
  | { type: "add-items"; clauses: AddClause[] }
  | { type: "remove-item"; productPhrase: string }
  | { type: "set-quantity"; productPhrase: string; quantity: number }
  | { type: "hold-bill"; tableLabel: string }
  | { type: "stock-check"; productPhrase: string }
  | { type: "product-search"; query: string }
  | { type: "sales-summary" }
  | { type: "cart-contents" }
  | { type: "switch-preset"; preset: "fnb" | "retail" }
  | { type: "switch-theme"; theme: "light" | "dark" | "kiroween" }
  | { type: "order-discount"; discount: { type: "percent" | "fixed"; value: number } }
  | { type: "checkout"; method: "Cash" | "Card" | "QR Pay"; tendered?: number }
  | { type: "clear-cart" }
  | { type: "void-transaction" }
  | { type: "unrecognized"; raw: string }

export interface AddClause {
  productPhrase: string
  quantity: number
  variantPhrase?: string
  note?: string
  tableNumber?: number
}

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
```

### Command Engine (`src/lib/chat/pos-command-engine.ts`)

Pure function signature:

```typescript
export interface EngineSnapshot {
  preset: "fnb" | "retail"
  products: Product[]           // already filtered to active preset
  cartItems: CartItem[]
  orderConfig: OrderConfig
  heldBillsCount: number
  transactionsToday: Transaction[]
  lastTransaction: Transaction | null
  grandTotal: number
}

export function parseCommand(raw: string, snapshot: EngineSnapshot): ParseResult
```

Internally organized as small pure helpers: `splitAddClauses`, `extractQuantity`, `extractTableNumber`, `extractVariantPhrase`, `extractNote`, `matchProduct` (delegates to `fuzzy-match.utils.ts`), `extractDiscount`, `extractCheckout`. Each is unit-testable in isolation; `parseCommand` composes them.

### Fuzzy Matching (`src/lib/chat/fuzzy-match.utils.ts`)

```typescript
export function normalize(text: string): string
export function matchConfidence(phrase: string, candidateName: string): number // 0..1
export function rankProducts(phrase: string, products: Product[]): ChoiceOption[] // desc by confidence
```

Confidence combines exact/substring match boosts with a normalized Levenshtein-based similarity so typos and abbreviations still score reasonably. Selection rules (auto-select ≥0.8 with ≥0.1 gap; choice prompt for 0.5–"within 0.1 of top"; none found below 0.5) are applied by the engine, not by the scorer itself, so the scorer stays a simple pure function.

### Chat Store (`src/store/chat-store.ts`)

```typescript
interface ChatState {
  messages: ChatMessage[]
  proposals: ProposalCard[]
  processing: boolean

  submitMessage: (text: string) => void
  selectChoice: (messageId: string, optionId: string) => void
  approveProposal: (proposalId: string) => void
  rejectProposal: (proposalId: string) => void
  clearChat: () => void
}
```

- `submitMessage` trims and rejects whitespace-only input; otherwise appends a cashier `ChatMessage`, sets `processing = true`, builds an `EngineSnapshot` from the live stores, calls `parseCommand`, then after the ~300 ms delay applies the result (Direct_Action → mutate stores + append Result_Card; Sensitive_Action → append PENDING `ProposalCard`; ambiguous → append `ChoicePrompt` message; unrecognized → append plain reply from `CHAT_LABELS.unrecognized` + examples) and sets `processing = false`.
- `approveProposal` re-builds a fresh `EngineSnapshot`, re-validates the specific proposal's preconditions (cart non-empty for checkout/clear, transaction exists for void, discount still well-formed), and only then calls the matching store action (`useCartStore.setOrderDiscount`, `useCartStore.reset`, `useTransactionStore.voidTransaction`, or the checkout sequence `useTransactionStore.addTransaction` + `useCartStore.clearAfterCheckout`). On failure it sets status `REJECTED` and appends an error message instead.
- `rejectProposal` only flips status to `REJECTED`; never touches other stores.
- History is persisted via Zustand `persist` (`name: "kiro-pos-chat"`), capped to the most recent 200 messages on every append, and a custom `onRehydrateStorage`/`merge` marks any `PENDING` proposal as `REJECTED` + `expired: true` and any unresolved `choicePrompt` as `resolved: true` (so chips render disabled). Malformed persisted JSON (wrong shape) falls back to `{ messages: [], proposals: [] }` without throwing, matching the guard pattern already used in `catalog-store.ts`'s `readPersistedStock`.

### Transaction Store addition — void support

`transaction-store.ts` currently has no way to void a transaction and `Transaction.status` already supports `"VOIDED"`. This design adds the minimal missing piece:

```typescript
interface TransactionState {
  transactions: Transaction[]
  lastInvoiceId: string | null
  addTransaction: (input: NewTransactionInput) => Transaction
  voidLastTransaction: () => Transaction | null
}
```

`voidLastTransaction` finds the most recent transaction with `status === "PAID"` (scanning from the end of the array, so a transaction already voided is skipped), sets its `status` to `"VOIDED"` in place via `set`, and returns the updated transaction (or `null` if none is eligible). It does not touch stock or the cart — voiding a sale is a bookkeeping action only, consistent with existing POS behavior where stock was already deducted at add-to-cart time and kept deducted through checkout.

### Components (`src/components/chat/`)

| File | Responsibility |
|---|---|
| `chat-view.tsx` | Full-page layout: message stream + `ChatInput`, empty state with `ExampleChips`, Clear Chat button. Mounted by `main-content.tsx` when `activeView === "chat"`. |
| `quick-chat-drawer.tsx` | Radix `Dialog`-based slide-over from the right, reusing `chat-view.tsx`'s message-stream content in a narrower shell. Opened/closed by local state owned in `pos-layout.tsx`, mirroring the existing `CartDrawer` pattern. |
| `message-bubble.tsx` | Renders one `ChatMessage`: cashier vs assistant style, embeds `ResultCard`, `ChoiceChips`, or links to a `ProposalCard` by id. |
| `chat-input.tsx` | Textarea + send button; Enter submits, Shift+Enter inserts newline; calls `useChatStore.submitMessage`. |
| `proposal-card.tsx` | Shield icon, title, formatted params (`formatPrice` for money), status badge, Approve/Reject buttons (hidden when not PENDING), expired note when `expired`. |
| `result-card.tsx` | Renders `ResultCardData` lines + optional grand total with `tabular-nums`. |
| `choice-chips.tsx` | Up to 5 buttons from `ChoicePrompt.options`; disabled when `resolved`. |
| `example-chips.tsx` | Static list of 5–6 example command strings from `CHAT_LABELS.examples`; clicking calls `submitMessage`. |

### Labels (`src/lib/chat/chat-labels.utils.ts`)

All chat-visible strings live here, following the existing `checkout-labels.utils.ts` pattern (`CHAT_LABELS`, `PROPOSAL_LABELS`, `EXAMPLE_COMMANDS`).

### Mounting points

- `main-content.tsx`: replace the generic placeholder branch for `activeView === "chat"` with `<ChatView />`, keeping the `pos` branch untouched and leaving `shift`/`settings` placeholders as-is.
- `pos-layout.tsx`: add a `Copilot_Button` (icon button, `MessageSquare` from lucide-react) in a small header bar above `SearchBar`, toggling local `copilotOpen` state that renders `<QuickChatDrawer open={copilotOpen} onClose={...} />`, mirroring the existing `CartDrawer`/`drawerOpen` wiring already in that file.

### Steering file (`.kiro/steering/chat-safety.md`)

```markdown
---
inclusion: fileMatch
fileMatchPattern: "src/components/chat/**|src/lib/chat/**"
---

# Chat Copilot Safety Rules

- Read actions (stock check, search, sales summary, cart contents, preset/theme switch) and add-to-cart actions execute directly as soon as the Command_Engine resolves them.
- Order_Discount, checkout/pay, clear cart, and void last transaction are Sensitive_Actions. They must always produce a Proposal_Card with Approve and Reject controls, and must only execute from an explicit Approve click in `chat-store.ts`. Never call `useCartStore.setOrderDiscount`, the checkout sequence, `useCartStore.reset`, or `useTransactionStore.voidLastTransaction` directly from message parsing.
```

## Data Models

Reuses `Product`, `CartItem`, `OrderConfig`, `CartTotals` from `src/types/pos.types.ts` and `Transaction`, `HeldBill`, `PaymentLine` from `src/types/transaction.types.ts` unchanged. New types added in `src/types/chat.types.ts` as listed above. `transaction.types.ts` is unchanged (status already includes `"VOIDED"`); only `transaction-store.ts` gains `voidLastTransaction`.

## Error Handling

- All engine-detected problems are returned as `EngineError` values, never thrown exceptions; the Chat_Store maps each error code to a `CHAT_LABELS` message (e.g. invalid quantity, invalid table range, out of stock, cash shortfall with the exact USD amount via `formatPrice`).
- Ambiguous/ no-match product lookups never throw; they produce a `ChoicePrompt` or a "not found" reply and leave all stores untouched.
- Proposal re-validation failures on Approve are handled the same way: no throw, status set to `REJECTED`, explanatory assistant message appended.
- Persisted chat data that fails shape validation on load resets to an empty store (no throw), matching existing guard patterns in `catalog-store.ts`.

## Testing Strategy

**Unit tests** cover concrete examples and edge cases: Example_Chip count and click behavior, Enter vs Shift+Enter, accessible names/keyboard operability of input/Approve/Reject/Clear Chat, the exact 4-item Sensitive_Action set, steering file front matter and content, static mounting in `main-content.tsx`/`pos-layout.tsx`, empty-cart hold/checkout/void-with-no-transactions error paths, and the cash-amount-missing prompt.

**Property-based tests** (≥100 iterations each, using generated products/carts/commands) cover the Command_Engine, fuzzy matching, Chat_Store transitions, persistence round-trip, and the new `voidLastTransaction`, per the Correctness Properties below.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do.*

### Property 1: Clear Chat empties history

For any sequence of messages and proposals accumulated in the Chat_Store, calling `clearChat` results in an empty `messages` array and an empty `proposals` array.

**Validates: Requirements 1.6**

### Property 2: Whitespace-only submission is a no-op

For any string composed entirely of whitespace (including the empty string), calling `submitMessage` with it leaves `messages` and `proposals` unchanged.

**Validates: Requirements 3.5**

### Property 3: Every submission yields exactly one cashier and one assistant message

For any non-whitespace message string, calling `submitMessage` appends exactly one message with role `"cashier"` immediately, and after processing completes, exactly one additional message with role `"assistant"`.

**Validates: Requirements 3.6**

### Property 4: Case-insensitive parsing is stable

For any supported command string and any case variant of it (all upper, all lower, mixed), `parseCommand` returns an `Intent` of the same `type` with the same structured fields.

**Validates: Requirements 4.2**

### Property 5: Unparseable text is always unrecognized with examples

For any random string that matches none of the engine's command grammars, `parseCommand` returns `{ type: "unrecognized" }`, and the Chat_Store's reply for it includes at least one example command drawn from `CHAT_LABELS`/`EXAMPLE_COMMANDS`.

**Validates: Requirements 4.4**

### Property 6: Missing quantity defaults to 1

For any valid single add-clause command that omits a quantity token, the parsed `AddClause.quantity` equals 1.

**Validates: Requirements 4.5, 5.1**

### Property 7: Invalid quantity rejects without mutating the cart

For any quantity token that is not a positive integer (zero, negative, decimal, or non-numeric), parsing an add command yields an `invalid-quantity` error, and executing it leaves `cartItems` and catalog stock unchanged.

**Validates: Requirements 4.6**

### Property 8: Multi-clause add commands split one-to-one

For any list of N well-formed add clauses (1 ≤ N ≤ 5) joined by "and" or commas, `parseCommand` returns an `add-items` intent with exactly N `AddClause` entries, each preserving its own quantity, variant phrase, and note.

**Validates: Requirements 4.7**

### Property 9: Successful add increases cart quantity and total correctly

For any catalog product with available stock ≥ requested quantity, executing its add intent increases the matching cart line's quantity by exactly the requested amount and the new grand total equals `computeTotals` applied to the resulting cart.

**Validates: Requirements 5.1, 5.2**

### Property 10: Kitchen note is stored only in fnb preset

For any add command containing a trailing note phrase, when the active preset is `fnb` the resulting cart line's `note` equals the parsed phrase; the same command under `retail` preset never attaches a note (no note field is populated).

**Validates: Requirements 5.3**

### Property 11: Table number is validated against the valid range and preset

For any integer N: if 1 ≤ N ≤ 12 and preset is `fnb`, an add command naming table N sets `orderConfig.tableNumber` to N; if N is outside 1–12, or preset is `retail`, the command returns an error and leaves `orderConfig` and `cartItems` unchanged.

**Validates: Requirements 5.4, 5.5**

### Property 12: Add requests are clamped to available stock

For any product with stock S and a requested quantity Q > S, executing the add intent increases the cart quantity by exactly S (never Q), and the reply states S as the available quantity; when S = 0 the cart is left unchanged and the reply states the product is out of stock.

**Validates: Requirements 5.6, 5.7**

### Property 13: Remove and set-quantity resolve only existing lines

For any cart and any product phrase that matches an existing line, `remove-item` deletes that line (and restores its quantity's stock) and `set-quantity` changes the line's quantity to the requested value while adjusting catalog stock by exactly the signed difference; for any product phrase matching no cart line, both intents leave `cartItems` and stock unchanged and report "not in cart".

**Validates: Requirements 5.8, 5.9, 5.10**

### Property 14: Hold requires a non-empty fnb cart

For any non-empty cart in `fnb` preset with a table label, `hold-bill` creates exactly one new `HeldBill` whose items and orderConfig match the cart at the moment of holding, and clears the cart without restoring stock; for any empty cart, `hold-bill` creates no held bill and leaves `heldBills` unchanged.

**Validates: Requirements 5.11, 5.12**

### Property 15: Stock check always reports the live value

For any product present in the active-preset catalog, `stock-check` returns a result whose reported stock exactly equals that product's current `stock` field.

**Validates: Requirements 6.1**

### Property 16: Product search matches the active preset and query

For any search query and any catalog state, the set of products listed by `product-search` equals the set of active-preset products whose name matches the query, each shown with its correct price.

**Validates: Requirements 6.2**

### Property 17: Sales summary only counts today's transactions

For any list of transactions with arbitrary timestamps and amounts, `sales-summary`'s reported count and total equal the count and sum of `grandTotal` restricted to transactions whose timestamp falls on the current local day.

**Validates: Requirements 6.3**

### Property 18: Cart-contents reporting is total-correct or empty

For any cart state, `cart-contents` either (non-empty case) lists every cart line with its quantity and a grand total equal to `computeTotals`'s result, or (empty case) replies that the cart is empty, with no other outcome possible.

**Validates: Requirements 6.4, 6.5**

### Property 19: Preset and theme switches apply the exact requested value

For any of the two preset phrases, `switch-preset` sets `useUiStore`'s `preset` to the matching value; for any of the three theme phrases, `switch-theme` sets `theme` to the matching value; no other store field changes.

**Validates: Requirements 6.6, 6.7**

### Property 20: Preset switch is visible to subsequent parses

For any command issued immediately after a preset switch, the `EngineSnapshot` passed to `parseCommand` contains only products of the new preset, so product resolution never returns a product belonging to the previous preset.

**Validates: Requirements 6.8**

### Property 21: Match confidence is bounded and monotonic with similarity

For any phrase and any candidate product name, `matchConfidence` returns a value in [0, 1]; for any phrase, a candidate that is an exact case-insensitive match never scores lower than a candidate that only partially matches.

**Validates: Requirements 7.1**

### Property 22: Unambiguous high-confidence match auto-selects

For any phrase where exactly one candidate scores ≥ 0.8 and every other candidate scores more than 0.1 below it, product resolution selects that candidate without producing a `ChoicePrompt`.

**Validates: Requirements 7.2**

### Property 23: Ambiguous matches produce a bounded, ordered choice prompt

For any phrase where two or more candidates score ≥ 0.5 and the top two scores differ by less than 0.1, product resolution returns at most 5 `ChoiceOption`s sorted by strictly descending confidence, and the cart is left unchanged.

**Validates: Requirements 7.3**

### Property 24: Choosing a chip completes the original command

For any ambiguous match scenario followed by `selectChoice` on one of the offered options, the resulting cart/store mutation is identical to what would occur if the original command had named that option's product unambiguously.

**Validates: Requirements 7.4**

### Property 25: No viable match leaves state untouched

For any phrase where every candidate scores below 0.5, product resolution reports "no product found" and leaves `cartItems`, `orderConfig`, and catalog stock unchanged.

**Validates: Requirements 7.5**

### Property 26: Variant-bearing product without a variant word prompts per variant

For any product that has variants and a command that names the product but no variant keyword, resolution returns exactly one `ChoiceOption` per variant of that product.

**Validates: Requirements 7.6**

### Property 27: Prior choice prompts become resolved after a new message

For any `ChoicePrompt` still `resolved: false`, submitting any further message sets that prompt's `resolved` to `true`, independent of the new message's content.

**Validates: Requirements 7.7**

### Property 28: Order-discount commands always propose, never mutate

For any percent value in [0, 100] or any non-negative fixed USD amount, an order-discount command appends exactly one `PENDING` `ProposalCard` of kind `"order-discount"` carrying that value, and `orderConfig.orderDiscount` is unchanged until approval.

**Validates: Requirements 8.2**

### Property 29: Clear-cart and void-transaction commands propose under their stated precondition

For any non-empty cart, "clear cart" appends a `PENDING` proposal and leaves `cartItems` unchanged; for any transaction list containing at least one `PAID` transaction, "void last transaction" appends a `PENDING` proposal referencing that transaction's id and leaves `transactions` unchanged. When the precondition fails (empty cart for clear is not restricted by this requirement; empty transaction list for void), no proposal is appended and a plain error is returned instead.

**Validates: Requirements 8.3, 8.4, 8.15**

### Property 30: Proposal card data always carries the required display fields

For any `ProposalCard`, the data available to the renderer includes a non-empty title, a `params` object appropriate to its `kind`, and a status in `{PENDING, APPROVED, REJECTED}`; Approve/Reject callbacks are present if and only if status is `PENDING`.

**Validates: Requirements 8.5, 8.8**

### Property 31: Approving a still-valid proposal executes exactly once and sets APPROVED

For any `PENDING` proposal whose precondition still holds at approval time, `approveProposal` calls the one store action corresponding to its `kind` exactly once, sets status to `APPROVED`, and appends a result message; calling `approveProposal` again on the same (now non-pending) id has no further effect.

**Validates: Requirements 8.6, 8.9, 8.12, 8.13, 8.14, 9.3**

### Property 32: Rejecting a proposal never executes it

For any `PENDING` proposal, `rejectProposal` sets status to `REJECTED` and never calls any of the underlying mutating store actions (cart, catalog, held bills, transactions, ui).

**Validates: Requirements 8.7, 8.9**

### Property 33: Approval re-validates and fails safe

For any `PENDING` proposal whose precondition has been invalidated by a store change since creation (cart emptied before a clear/checkout approval, or the referenced transaction already voided before a void approval), `approveProposal` sets status to `REJECTED`, appends an error message naming the reason, and does not call the underlying store action.

**Validates: Requirements 8.10, 8.11**

### Property 34: Checkout proposals carry correct payment details

For any non-empty cart: a cash-checkout command with tendered amount ≥ grand total produces a proposal whose params include method `"Cash"`, the grand total, the tendered amount, and a change due equal to `computeChange`; a card/QR-Pay checkout command produces a proposal with a single payment line equal to the grand total.

**Validates: Requirements 9.1, 9.2**

### Property 35: Checkout error paths never create a proposal

For any empty cart, a checkout command of any method never appends a proposal and replies that the cart is empty; for any cash checkout where tendered amount < grand total, no proposal is appended and the reply states the exact shortfall in USD; for any cash checkout with no tendered amount token, no proposal is appended and the reply asks for the amount.

**Validates: Requirements 9.4, 9.5, 9.6**

### Property 36: Chat history persistence round-trips

For any sequence of valid `ChatMessage`/`ProposalCard` values, serializing the Chat_Store state and then restoring it from that serialized form yields messages in the same original order with equal content.

**Validates: Requirements 10.1, 10.2**

### Property 37: Rehydration expires pending proposals and resolves old choices

For any persisted state containing proposals with mixed statuses, after rehydration every proposal that was `PENDING` becomes `REJECTED` with `expired: true`, every proposal that was already `APPROVED` or `REJECTED` is unchanged, and every `ChoicePrompt` present at persist time has `resolved: true`.

**Validates: Requirements 10.3, 10.5**

### Property 38: Malformed persisted data never throws

For any arbitrary JSON value that does not match the expected `{ messages, proposals }` shape (wrong types, missing fields, non-object), loading it through the store's rehydration logic produces an empty `messages` and `proposals` array and does not throw.

**Validates: Requirements 10.6**

### Property 39: History is capped at 200 messages, newest retained

For any sequence of N appended messages where N > 200, after all appends the store's `messages` array has length 200 and equals the last 200 messages of the sequence in original relative order.

**Validates: Requirements 10.7**

### Property 40: Voiding only ever affects the most recent eligible transaction

For any non-empty list of transactions containing at least one with status `"PAID"`, `voidLastTransaction` sets the status of the most recent `"PAID"` transaction (by array order) to `"VOIDED"` and leaves every other transaction's status unchanged; for any list with no `"PAID"` transaction, it returns `null` and leaves `transactions` unchanged.

**Validates: Requirements 8.4, 8.14**

## Property Reflection

- Properties 8.12–8.14 (per-kind approval execution) were folded into Property 31, which is parameterized over `kind` rather than repeated per action, since each is an instance of "approval executes the one matching store call and sets APPROVED."
- Property 9.3 (approved checkout specifics: transaction created, cart cleared, stock kept, invoice reply) was merged into Property 31 as the checkout-kind instance, avoiding a near-duplicate "approval executes" property.
- The separate "stock stays deducted after checkout" check was absorbed into Property 31 rather than stated as its own property, since it is an assertion about the one checkout execution, not an independent behavior.
- Properties for 8.3 (clear-cart proposes) and 8.4/8.15 (void proposes / void-with-none errors) were combined into Property 29 because they share the identical "propose under precondition, else plain error" shape.
- The out-of-stock edge case (5.7) was folded into Property 12 as the S = 0 boundary of the same clamping behavior, rather than a standalone property.
- Property 27 (stale choice prompts marked resolved) and Property 37 (rehydration resolves choice prompts) are kept distinct because one is a live-session transition and the other is a persistence-boundary transition; they exercise different code paths (`submitMessage` vs `merge`/`onRehydrateStorage`).

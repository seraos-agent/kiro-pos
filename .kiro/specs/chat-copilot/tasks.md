# Implementation Plan: Chat Copilot

## Overview

Implementation language is TypeScript (strict). Work proceeds bottom-up: steering file, types and labels, then `voidLastTransaction`, the pure Command_Engine, the persisted Chat_Store, the UI components, and finally the drawer and mounting. The last task runs `npm run lint` and `npm run build` and reports the results.

Project rules that apply to every task: named exports (except `page.tsx`/`layout.tsx`), kebab-case file names, one component per file, no `any`, no `@ts-ignore`, no inline style, no edits in `src/components/ui/`, no edits to Shift & Reports files, all user-visible strings from `CHAT_LABELS`, and money shown with `formatPrice` and `tabular-nums`.

The repository has no test runner yet. Task 1.5 adds Vitest and fast-check (optional). All test sub-tasks are optional and depend on it.

## Tasks

- [x] 1. Steering file, types, labels, and test tooling
  - [x] 1.1 Create the steering file `.kiro/steering/chat-safety.md`
    - Front matter: `inclusion: fileMatch` and `fileMatchPattern: "src/components/chat/**|src/lib/chat/**"`
    - State that read and add-to-cart actions may execute directly
    - State that Order_Discount, checkout/pay, clear cart, and void transaction must go through a Proposal_Card with Approve and Reject from the Cashier first, and must execute only from `approveProposal` in `chat-store.ts`
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

  - [x] 1.2 Create `src/types/chat.types.ts`
    - Define `ChatRole`, `ProposalStatus`, `ProposalKind`, `ProposalParams`, `ProposalCard`, `ChoiceOption`, `ChoicePrompt`, `ResultCardData`, `ChatMessage` as in the design
    - _Requirements: 8.5, 10.1, 13.5_

  - [x] 1.3 Create `src/types/intent.types.ts`
    - Define `Intent`, `AddClause`, `EngineError`, `ParseResult`, and `EngineSnapshot`
    - The design places `intent.types.ts` in `src/lib/chat/` in one place and `src/types/` in another. Use `src/types/` to satisfy requirement 13.5.
    - _Requirements: 4.2, 4.3, 13.5_

  - [x] 1.4 Create `src/lib/chat/chat-labels.utils.ts`
    - Export `CHAT_LABELS`, `PROPOSAL_LABELS`, and `EXAMPLE_COMMANDS` (5 to 6 entries)
    - Cover every user-visible string: placeholders, accessible names (input, send, Approve, Reject, Clear Chat, Copilot), empty state, thinking text, status badges, expired note, and every `EngineError` message as a function or template where amounts are needed
    - Follow the pattern in `src/lib/checkout-labels.utils.ts`
    - _Requirements: 1.2, 8.5, 10.4, 13.1, 13.2_

  - [x]* 1.5 Add test tooling
    - Done: `vitest` and `fast-check` are installed, `vitest.config.mts` holds the `@/` and `@apps/` aliases, and `npm test` runs `vitest --run`.
    - Install `vitest` and `fast-check` as devDependencies, add `vitest.config.ts` with the `@/` alias, and add a `test` script (`vitest --run`)
    - _Requirements: 13.8_

- [x] 2. Void support in the transaction store
  - [x] 2.1 Add `voidLastTransaction` to `src/store/transaction-store.ts`
    - Add `voidLastTransaction: () => Transaction | null` to `TransactionState`
    - Find the most recent transaction with `status === "PAID"`, set it to `"VOIDED"`, and return it, or return `null` if none exists
    - Do not touch stock or the cart. Keep the existing persist config.
    - _Requirements: 8.4, 8.14_

  - [ ]* 2.2 Write property test for `voidLastTransaction`
    - **Property 40: Voiding only ever affects the most recent eligible transaction**
    - **Validates: Requirements 8.4, 8.14**

- [x] 3. Command engine (pure logic)
  - [x] 3.1 Create `src/lib/chat/fuzzy-match.utils.ts`
    - Implement `normalize`, `matchConfidence` (0 to 1, exact and substring boosts plus normalized Levenshtein), and `rankProducts` (descending confidence)
    - _Requirements: 7.1_

  - [ ]* 3.2 Write property tests for fuzzy matching and selection rules
    - **Property 21: Match confidence is bounded and monotonic with similarity**
    - **Property 22: Unambiguous high-confidence match auto-selects**
    - **Property 23: Ambiguous matches produce a bounded, ordered choice prompt**
    - **Property 25: No viable match leaves state untouched**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.5**

  - [x] 3.3 Create `src/lib/chat/pos-command-engine.ts`
    - Export `parseCommand(raw, snapshot): ParseResult` as pure functions with no store access and no network
    - Helpers: `splitAddClauses` ("and" or comma), `extractQuantity` (default 1, `invalid-quantity` otherwise), `extractTableNumber` (range 1 to 12, `table-not-allowed-retail`), `extractVariantPhrase`, `extractNote`, `extractDiscount` (percent or USD), `extractCheckout` (Cash, Card, QR Pay, tendered amount)
    - Recognize all intents in the design, case-insensitively, and return `unrecognized` otherwise
    - Apply product resolution rules: auto-select at 0.8 or higher with a 0.1 gap, up to 5 choices when ambiguous, `product-not-found` below 0.5, one choice per variant when the product has variants and no variant word is given
    - Apply stock clamping (`insufficient-stock`, `out-of-stock`), cart errors (`not-in-cart`, `empty-cart`, `empty-cart-hold`, `no-transactions`), and checkout errors (`cart-empty-checkout`, `cash-shortfall`, `cash-amount-missing`)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.10, 5.12, 7.2, 7.3, 7.5, 7.6, 8.15, 9.4, 9.5, 9.6_

  - [x] 3.4 Create `src/lib/chat/result-card.builders.ts`
    - Pure builders returning `ResultCardData` for each Result_Card kind (items added, removed, quantity set, stock check, product search, sales summary for the current local day, cart contents, hold, preset, theme, checkout, discount, cart cleared, voided)
    - _Requirements: 2.2, 5.1, 5.8, 6.1, 6.2, 6.3, 6.4_

  - [ ]* 3.5 Write property tests for the parser
    - **Property 4: Case-insensitive parsing is stable**
    - **Property 5: Unparseable text is always unrecognized with examples**
    - **Property 6: Missing quantity defaults to 1**
    - **Property 7: Invalid quantity rejects without mutating the cart**
    - **Property 8: Multi-clause add commands split one-to-one**
    - **Validates: Requirements 4.2, 4.4, 4.5, 4.6, 4.7**

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Chat store
  - [x] 5.1 Create `src/store/chat-store.ts` with message submission and Direct_Actions
    - State: `messages`, `proposals`, `processing`. Actions: `submitMessage`, `selectChoice`, `clearChat`.
    - `submitMessage`: ignore whitespace-only input; append the cashier message; set `processing` for about 300 ms; build an `EngineSnapshot` from the live stores; call `parseCommand`; apply the result; mark earlier unresolved choice prompts as resolved
    - Execute Direct_Actions through `useCartStore`, `useCatalogStore`, `useHeldBillsStore`, `useTransactionStore`, and `useUiStore`: add (with variant, note, table, stock clamp), remove, set quantity (stock adjusted by the difference), hold (fnb only), stock check, search, sales summary, cart contents, preset switch, theme switch
    - Map every `EngineError` to a `CHAT_LABELS` reply, and reply with `EXAMPLE_COMMANDS` for unrecognized input
    - Sensitive intents (order discount, checkout, clear cart, void) append a PENDING `ProposalCard` and never mutate other stores here
    - `selectChoice` re-runs the pending command with the chosen product or variant and appends a confirmation
    - _Requirements: 1.6, 3.5, 3.6, 3.7, 4.4, 4.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 7.3, 7.4, 7.5, 7.6, 7.7, 8.1, 8.2, 8.3, 8.4, 8.9, 8.15, 9.1, 9.2, 9.4, 9.5, 9.6_

  - [x] 5.2 Add `approveProposal` and `rejectProposal` to `chat-store.ts`
    - `approveProposal`: only act on PENDING proposals; rebuild a fresh snapshot and re-validate (cart non-empty for checkout and clear, tendered still covers the total, transaction still PAID for void, discount still valid)
    - On success, call exactly one store action: `useCartStore.setOrderDiscount`, `useCartStore.reset`, `useTransactionStore.voidLastTransaction`, or checkout via `useTransactionStore.addTransaction` then `useCartStore.clearAfterCheckout` (stock stays deducted). Then set APPROVED and append a result message that includes the `INV-YYYYMMDD-NNN` ID for checkout.
    - On failure, set REJECTED, skip the action, and append an error message with the reason
    - `rejectProposal`: set REJECTED only, with no other store call
    - _Requirements: 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 8.12, 8.13, 8.14, 9.3_

  - [x] 5.3 Add persistence, expiry, and the 200-message cap to `chat-store.ts`
    - Wrap with Zustand `persist` (`name: "kiro-pos-chat"`, `partialize` to `messages` and `proposals`)
    - Cap messages to the newest 200 on every append
    - Custom `merge` or `onRehydrateStorage`: validate shape and fall back to empty history without throwing; set PENDING proposals to REJECTED with `expired: true`; set every `choicePrompt.resolved` to `true`
    - Avoid hydration mismatch: expose a hydration flag or use `skipHydration` with a client-side rehydrate, following the pattern already used in the other persisted stores
    - _Requirements: 10.1, 10.2, 10.3, 10.5, 10.6, 10.7, 10.8_

  - [ ]* 5.4 Write property tests for store basics
    - **Property 1: Clear Chat empties history**
    - **Property 2: Whitespace-only submission is a no-op**
    - **Property 3: Every submission yields exactly one cashier and one assistant message**
    - **Property 27: Prior choice prompts become resolved after a new message**
    - **Validates: Requirements 1.6, 3.5, 3.6, 7.7**

  - [ ]* 5.5 Write property tests for Direct_Actions
    - **Property 9: Successful add increases cart quantity and total correctly**
    - **Property 10: Kitchen note is stored only in fnb preset**
    - **Property 11: Table number is validated against the valid range and preset**
    - **Property 12: Add requests are clamped to available stock**
    - **Property 13: Remove and set-quantity resolve only existing lines**
    - **Property 14: Hold requires a non-empty fnb cart**
    - **Property 15: Stock check always reports the live value**
    - **Property 16: Product search matches the active preset and query**
    - **Property 17: Sales summary only counts today's transactions**
    - **Property 18: Cart-contents reporting is total-correct or empty**
    - **Property 19: Preset and theme switches apply the exact requested value**
    - **Property 20: Preset switch is visible to subsequent parses**
    - **Property 24: Choosing a chip completes the original command**
    - **Property 26: Variant-bearing product without a variant word prompts per variant**
    - **Validates: Requirements 5.1 to 5.12, 6.1 to 6.8, 7.4, 7.6**

  - [ ]* 5.6 Write property tests for Sensitive_Actions
    - **Property 28: Order-discount commands always propose, never mutate**
    - **Property 29: Clear-cart and void-transaction commands propose under their stated precondition**
    - **Property 31: Approving a still-valid proposal executes exactly once and sets APPROVED**
    - **Property 32: Rejecting a proposal never executes it**
    - **Property 33: Approval re-validates and fails safe**
    - **Property 34: Checkout proposals carry correct payment details**
    - **Property 35: Checkout error paths never create a proposal**
    - **Validates: Requirements 8.2, 8.3, 8.4, 8.6 to 8.15, 9.1 to 9.6**

  - [ ]* 5.7 Write property tests for persistence
    - **Property 36: Chat history persistence round-trips**
    - **Property 37: Rehydration expires pending proposals and resolves old choices**
    - **Property 38: Malformed persisted data never throws**
    - **Property 39: History is capped at 200 messages, newest retained**
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.5, 10.6, 10.7**

- [x] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Chat UI components in `src/components/chat/`
  - [x] 7.1 Create `result-card.tsx`, `choice-chips.tsx`, and `example-chips.tsx`
    - `ResultCard`: render `ResultCardData` lines and optional grand total with `formatPrice` and `tabular-nums`
    - `ChoiceChips`: up to 5 buttons from `ChoicePrompt.options`, disabled when `resolved`, keyboard operable, calling `selectChoice`
    - `ExampleChips`: render `EXAMPLE_COMMANDS` and call `submitMessage` on click
    - Use theme tokens and Tailwind classes only
    - _Requirements: 1.2, 1.3, 1.8, 2.2, 2.3, 2.4, 7.7, 10.5, 13.1, 13.3_

  - [x] 7.2 Create `proposal-card.tsx`
    - Shield icon, title, parameter details (discount value, payment method, total, tendered, change due via `formatPrice`), status badge (Pending, Approved, Rejected), and Approve and Reject buttons with accessible names
    - Show the buttons only when status is PENDING; otherwise show the status as text. When `expired`, show the expired note and no buttons.
    - _Requirements: 8.5, 8.8, 10.4, 13.2, 13.3_

  - [x] 7.3 Create `message-bubble.tsx`
    - Distinct cashier and assistant bubble styles; embed `ResultCard`, `ChoiceChips`, and `ProposalCard` (looked up by `proposalId`)
    - _Requirements: 2.1, 2.2, 2.3, 8.5_

  - [x] 7.4 Create `chat-input.tsx`
    - Textarea and send button with accessible names; Enter submits, Shift+Enter inserts a newline, send button submits; clear the field after submit
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 13.2, 13.3_

  - [x] 7.5 Create `chat-view.tsx`
    - Centered message stream, floating `ChatInput`, empty state with `ExampleChips`, Clear Chat button with accessible name, thinking animation while `processing`, auto-scroll to the newest message
    - Render after hydration to avoid a mismatch; no horizontal scroll at 360px
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.7, 1.8, 3.7, 10.8, 13.2_

  - [ ]* 7.6 Write property and unit tests for chat UI data and behavior
    - **Property 30: Proposal card data always carries the required display fields**
    - Unit tests: 5 to 6 Example_Chips, Enter vs Shift+Enter, accessible names, Approve and Reject hidden when not PENDING, exact set of four sensitive kinds
    - **Validates: Requirements 1.2, 3.2, 3.3, 8.1, 8.5, 8.8, 13.2**

- [x] 8. Drawer and mounting
  - [x] 8.1 Create `quick-chat-drawer.tsx`
    - Slide-over from the right using `@radix-ui/react-dialog`, mirroring `src/components/pos/cart-drawer.tsx`
    - Host the same stream, input, and empty state as `ChatView` from the shared `useChatStore`; closing keeps history
    - Do not edit files in `src/components/ui/`
    - _Requirements: 11.2, 11.3, 11.4, 11.5_

  - [x] 8.2 Mount `ChatView` in `src/components/layout/main-content.tsx`
    - Render `<ChatView />` when `activeView === "chat"`; leave the `pos`, `shift`, and `settings` branches unchanged
    - _Requirements: 11.6, 13.6_

  - [x] 8.3 Add the Copilot_Button and drawer to `src/components/pos/pos-layout.tsx`
    - Add a header bar with a "Copilot" button (`MessageSquare` icon from lucide-react) above `SearchBar`, local `copilotOpen` state, and `<QuickChatDrawer />`, mirroring the existing `CartDrawer` wiring
    - Label comes from `CHAT_LABELS`
    - _Requirements: 11.1, 11.2, 11.3_

  - [ ]* 8.4 Write unit tests for mounting
    - Copilot_Button is present in the register header and opens the drawer; `main-content.tsx` renders `ChatView` for the chat view; the steering file front matter and content match requirement 12
    - _Requirements: 11.1, 11.2, 11.6, 12.1, 12.2, 12.3, 12.4_

- [x] 9. Final task - Run lint and build and report results
  - Run `npm run lint` and `npm run build` from the project root
  - Fix any errors found in the chat-copilot files, then re-run both commands
  - Report the final outcome of each command in the completion message: exit code, error and warning counts for lint, and build success or the exact failure
  - Confirm that no files in `src/components/ui/` or the Shift & Reports view were changed
  - _Requirements: 13.4, 13.7, 13.8, 13.9, 13.10, 13.6_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP. They depend on task 1.5.
- Each task references specific requirements for traceability.
- Sensitive_Actions execute only from `approveProposal`. Never call `setOrderDiscount`, the checkout sequence, `reset`, or `voidLastTransaction` from message parsing.
- Property tests validate universal correctness properties. Unit tests validate specific examples and edge cases.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4"] },
    { "id": 1, "tasks": ["1.5", "2.1", "3.1"] },
    { "id": 2, "tasks": ["2.2", "3.2", "3.3", "3.4"] },
    { "id": 3, "tasks": ["3.5"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["5.2"] },
    { "id": 7, "tasks": ["5.3"] },
    { "id": 8, "tasks": ["5.4", "5.5", "5.6", "5.7"] },
    { "id": 9, "tasks": ["6"] },
    { "id": 10, "tasks": ["7.1", "7.2", "7.4"] },
    { "id": 11, "tasks": ["7.3"] },
    { "id": 12, "tasks": ["7.5"] },
    { "id": 13, "tasks": ["7.6", "8.1"] },
    { "id": 14, "tasks": ["8.2", "8.3"] },
    { "id": 15, "tasks": ["8.4"] },
    { "id": 16, "tasks": ["9"] }
  ]
}
```

# Requirements Document

## Introduction

Chat Copilot adds a Chat-to-POS panel to KIRO POS. A cashier types free-text English commands such as "Add 2 Iced Oat Latte large less ice and 1 Butter Croissant to Table 4", "Apply 15% discount", or "Checkout with Cash $20". The Command_Engine runs 100% locally in the browser with no API key. It parses each command, resolves product names against the catalog, and either executes the action immediately and shows a compact Result_Card (Direct_Action), or shows a Proposal_Card that the cashier must approve or reject (Sensitive_Action).

The Sensitive_Actions are exactly four: order discount, checkout/pay, clear cart, and void last transaction. Every other recognized command is a Direct_Action.

The Chat_Copilot is available in two places: the "Chat Copilot" page rendered in the main content area, and a Quick_Chat_Drawer that slides in from the right of the POS Register so that cart changes are visible in real time. Chat history persists in localStorage. A Proposal_Card still PENDING at reload becomes an expired REJECTED proposal.

The UI language is English and the currency is USD. All three themes (Light, OLED Dark, Kiroween) are supported. The chat style is minimalist and clean: a centered message stream, neat bubbles, and a floating input at the bottom. The feature reuses the existing stores (cart, catalog, held bills, transactions, UI) and does not change Shift & Reports. `npm run lint` and `npm run build` must pass and be reported.

## Glossary

- **Chat_Copilot**: The Chat-to-POS feature as a whole.
- **Chat_View**: The component `chat-view.tsx` mounted on the "Chat Copilot" page in `main-content.tsx`.
- **Quick_Chat_Drawer**: The component `quick-chat-drawer.tsx`, a slide-over panel from the right that hosts the Chat_View content and is opened from the Copilot_Button.
- **Copilot_Button**: The button labeled "Copilot" in the header of the POS Register in `pos-layout.tsx`.
- **Command_Engine**: The local, browser-only logic in `src/lib/chat/pos-command-engine.ts` that parses a command and returns an Intent and a reply, with no network call and no API key.
- **Chat_Store**: The Zustand store in `src/store/chat-store.ts`, persisted to localStorage, holding Chat_Messages and Proposal_Cards and providing the approve and reject functions.
- **Cart_Store**: The existing Zustand store `useCartStore`.
- **Catalog_Store**: The existing Zustand store `useCatalogStore`.
- **Held_Bills_Store**: The existing Zustand store for held bills.
- **Transaction_Store**: The existing Zustand store `transaction-store`.
- **UI_Store**: The existing Zustand store `ui-store`, holding the Active_Preset, theme, and active view.
- **Chat_Message**: One entry of chat history, authored by the Cashier or the Chat_Copilot.
- **Intent**: A structured, typed representation of a parsed command.
- **Direct_Action**: An Intent that the Command_Engine executes immediately and reports with a Result_Card.
- **Sensitive_Action**: An Intent that requires a Proposal_Card. The set is exactly: order discount, checkout/pay, clear cart, void last transaction.
- **Order_Discount**: A discount on the whole order, given as a percent (for example 15%) or as a USD amount (for example $5).
- **Proposal_Card**: A card in the chat with a shield icon, the action title, parameter details, a status badge, and Approve and Reject buttons.
- **Proposal_Status**: One of PENDING, APPROVED, REJECTED. An expired proposal has status REJECTED and the flag `expired` set to true.
- **Result_Card**: A compact summary card inside an assistant message that reports the outcome of a Direct_Action, such as items added, stock level, cart contents, or sales summary.
- **Processing_State**: A brief state of about 300 ms in which the Chat_View shows a thinking animation before the assistant reply appears.
- **Example_Chip**: A one-click button in the empty state that submits an example command.
- **Choice_Chip**: A clickable button inside a Chat_Message that offers one candidate product or variant when the match is ambiguous.
- **Match_Confidence**: A score from 0 to 1 that expresses how well a typed product phrase matches a catalog product.
- **Cashier**: The person using the POS.
- **Active_Preset**: The business preset (`fnb` named "Café" or `retail` named "Retail Store") currently selected in the UI_Store.
- **Kitchen_Note**: A free-text note on an F&B cart line such as "less ice".
- **UI_Labels**: The constants module in `src/lib/chat/` that holds every user-visible string of the Chat_Copilot.
- **Chat_Steering_File**: The Kiro steering file `.kiro/steering/chat-safety.md`.

## Requirements

### Requirement 1: Chat View Layout

**User Story:** As a cashier, I want a clean chat page, so that I can read the conversation and type commands without distraction.

#### Acceptance Criteria

1. WHEN the active view is the "Chat Copilot" page, THE Chat_View SHALL render a centered message stream and a floating input at the bottom of the view.
2. WHILE the message history is empty, THE Chat_View SHALL display an empty state with 5 to 6 Example_Chips.
3. WHEN the Cashier clicks an Example_Chip, THE Chat_View SHALL submit the chip's command text as a Cashier message.
4. WHEN a new Chat_Message is appended, THE Chat_View SHALL scroll the message stream to the newest message.
5. THE Chat_View SHALL provide a Clear Chat button.
6. WHEN the Cashier clicks the Clear Chat button, THE Chat_Store SHALL remove all Chat_Messages and Proposal_Cards.
7. THE Chat_View SHALL fit viewports of 360px width and above without horizontal scrolling.
8. THE Chat_View SHALL render correctly in the Light, OLED Dark, and Kiroween themes using theme tokens and Tailwind classes.

### Requirement 2: Message Bubbles and Cards

**User Story:** As a cashier, I want clear bubbles and result cards, so that I can see at a glance what the Chat_Copilot did.

#### Acceptance Criteria

1. THE message-bubble component SHALL render Cashier messages and assistant messages with visually distinct bubble styles.
2. WHEN a Direct_Action completes, THE message-bubble component SHALL render a Result_Card in the assistant message that summarizes the outcome (for example items added or sales summary).
3. THE message-bubble component SHALL render Choice_Chips inside the assistant message that asked for a choice.
4. THE Chat_View SHALL display every monetary amount in USD using the existing money utilities, with the Tailwind class `tabular-nums`.

### Requirement 3: Message Input

**User Story:** As a cashier, I want a fast input, so that I can send commands with the keyboard.

#### Acceptance Criteria

1. THE chat-input component SHALL render a text input and a send button floating at the bottom of the Chat_View.
2. WHEN the Cashier presses Enter without Shift, THE chat-input component SHALL submit the message.
3. WHEN the Cashier presses Shift+Enter, THE chat-input component SHALL insert a newline and SHALL NOT submit the message.
4. WHEN the Cashier clicks the send button, THE chat-input component SHALL submit the message.
5. WHEN the Cashier submits a message that is empty or contains only whitespace, THE Chat_Store SHALL keep the message history unchanged.
6. WHEN a message is submitted, THE Chat_Store SHALL append the Cashier message and then set the Processing_State for about 300 ms before appending the assistant reply.
7. WHILE the Processing_State is active, THE Chat_View SHALL display a thinking animation.

### Requirement 4: Command Engine

**User Story:** As a cashier, I want commands understood locally, so that the copilot works offline without an API key.

#### Acceptance Criteria

1. THE Command_Engine SHALL reside in `src/lib/chat/pos-command-engine.ts` and SHALL run entirely in the browser with no network request and no API key.
2. WHEN the Cashier submits a message, THE Command_Engine SHALL parse the message case-insensitively into exactly one Intent or an unrecognized result.
3. THE Command_Engine SHALL be implemented as pure functions that do not read or write any store.
4. IF the Command_Engine cannot map a message to any Intent, THEN THE Chat_Copilot SHALL reply politely with supported command examples from UI_Labels.
5. WHEN an add command omits a quantity, THE Command_Engine SHALL use a quantity of 1.
6. IF the quantity in a command is not a positive integer, THEN THE Chat_Copilot SHALL reply with an error that states the quantity must be a whole number of 1 or more, and SHALL leave the Cart_Store unchanged.
7. WHEN a command contains several add clauses joined by "and" or a comma (for example "Add 2 Iced Oat Latte large less ice and 1 Butter Croissant to Table 4"), THE Command_Engine SHALL produce one add entry per clause with its own quantity, variant, and Kitchen_Note.

### Requirement 5: Direct Actions on the Cart

**User Story:** As a cashier, I want add, change, remove, and hold commands to run immediately, so that chat is as fast as tapping the grid.

#### Acceptance Criteria

1. WHEN an add command resolves to a product, THE Chat_Copilot SHALL add the requested quantity to the Cart_Store without a Proposal_Card and SHALL render a Result_Card listing the items added and the grand total in USD.
2. WHEN an add command contains a variant word (for example "large"), THE Chat_Copilot SHALL add the product with the matching variant.
3. WHEN an add command contains a Kitchen_Note (for example "less ice") and the Active_Preset is `fnb`, THE Chat_Copilot SHALL store the note on the added cart line.
4. WHEN an add command contains a table number (for example "to Table 4") and the Active_Preset is `fnb`, THE Chat_Copilot SHALL set the table to that number on the Cart_Store.
5. IF a command contains a table number outside the valid table range or contains a table number while the Active_Preset is `retail`, THEN THE Chat_Copilot SHALL reply with an error stating the valid range or that tables are available in Café mode only, and SHALL leave the Cart_Store unchanged.
6. WHEN an add request exceeds the available stock in the Catalog_Store, THE Chat_Copilot SHALL add only the available units and SHALL reply with the available quantity.
7. IF the selected product has stock of 0, THEN THE Chat_Copilot SHALL reply that the product is out of stock and SHALL leave the Cart_Store unchanged.
8. WHEN a remove command (for example "Remove Croissant") resolves to a cart line, THE Chat_Copilot SHALL remove that line through the Cart_Store and SHALL render a confirmation Result_Card.
9. WHEN a set-quantity command (for example "Set Espresso to 2") resolves to a cart line, THE Chat_Copilot SHALL change the line quantity through the Cart_Store so that stock is deducted or restored by the difference.
10. IF a remove or set-quantity command names a product that is not in the cart, THEN THE Chat_Copilot SHALL reply that the item is not in the cart.
11. WHEN the Cashier sends "Hold this bill as Table 4" with at least one cart item and the Active_Preset is `fnb`, THE Chat_Copilot SHALL hold the current bill with that table label through the Held_Bills_Store without a Proposal_Card.
12. IF a hold command is issued with an empty cart, THEN THE Chat_Copilot SHALL reply that the cart is empty.

### Requirement 6: Direct Actions for Reading and Settings

**User Story:** As a cashier, I want to look up stock, sales, and the cart and switch modes by chat, so that I do not leave the conversation.

#### Acceptance Criteria

1. WHEN the Cashier sends a stock check (for example "Check stock for Matcha Latte"), THE Chat_Copilot SHALL render a Result_Card with the matched product name and its current stock.
2. WHEN the Cashier sends a product search, THE Chat_Copilot SHALL render a Result_Card listing the matching products of the Active_Preset with their prices in USD.
3. WHEN the Cashier sends "Show today's sales summary", THE Chat_Copilot SHALL render a Result_Card with the transaction count and total sales in USD for the current day, computed from the Transaction_Store.
4. WHEN the Cashier sends "What's in the cart?", THE Chat_Copilot SHALL render a Result_Card listing the cart lines with quantities and the grand total in USD.
5. IF the cart is empty when the cart contents are requested, THEN THE Chat_Copilot SHALL reply that the cart is empty.
6. WHEN the Cashier sends "Switch to Retail Store" or "Switch to Café", THE Chat_Copilot SHALL set the Active_Preset through the UI_Store and SHALL reply with a confirmation.
7. WHEN the Cashier sends a theme command (for example "Enable Kiroween theme"), THE Chat_Copilot SHALL set the theme to Light, OLED Dark, or Kiroween through the UI_Store and SHALL reply with a confirmation.
8. WHEN the Cashier switches the Active_Preset, THE Command_Engine SHALL use the catalog and rules of the new preset for subsequent commands.

### Requirement 7: Fuzzy Product Matching

**User Story:** As a cashier, I want product names matched even when misspelled or abbreviated, so that I do not need to type exact names.

#### Acceptance Criteria

1. WHEN a command contains a product phrase, THE Command_Engine SHALL compute a Match_Confidence for each catalog product of the Active_Preset using normalized text and fuzzy comparison.
2. WHEN exactly one candidate has a Match_Confidence of 0.8 or higher and no other candidate scores within 0.1 of that score, THE Chat_Copilot SHALL select that product without asking the Cashier.
3. WHEN two or more candidates have a Match_Confidence of 0.5 or higher and the top two scores differ by less than 0.1, THE Chat_Copilot SHALL reply with up to 5 Choice_Chips ordered by descending Match_Confidence and SHALL leave the Cart_Store unchanged.
4. WHEN the Cashier clicks a Choice_Chip, THE Chat_Copilot SHALL continue the original command with the chosen product and SHALL append a confirmation message.
5. IF no candidate has a Match_Confidence of 0.5 or higher, THEN THE Chat_Copilot SHALL reply that no product was found and SHALL leave the Cart_Store unchanged.
6. WHEN a selected product has variants and the command contains no variant word, THE Chat_Copilot SHALL reply with a Choice_Chip for each variant.
7. WHEN the Cashier sends another message after a Choice_Chip message, THE Chat_View SHALL render the earlier Choice_Chips as disabled.

### Requirement 8: Sensitive Actions and Proposal Cards

**User Story:** As a cashier, I want risky actions to require my explicit approval, so that a typo in chat cannot discount, charge, clear, or void by accident.

#### Acceptance Criteria

1. THE Chat_Copilot SHALL treat exactly these four actions as Sensitive_Actions: Order_Discount, checkout/pay, clear cart, and void last transaction.
2. WHEN the Cashier sends an Order_Discount command with any percent value or any USD amount (for example "Apply 15% discount" or "Give $5 discount"), THE Chat_Copilot SHALL append a Proposal_Card with status PENDING and SHALL leave the Cart_Store unchanged.
3. WHEN the Cashier sends "Clear cart" with at least one cart item, THE Chat_Copilot SHALL append a Proposal_Card with status PENDING and SHALL leave the Cart_Store unchanged.
4. WHEN the Cashier sends "Void last transaction" and the Transaction_Store contains at least one transaction, THE Chat_Copilot SHALL append a Proposal_Card with status PENDING and SHALL leave the Transaction_Store unchanged.
5. THE Proposal_Card SHALL display a shield icon, the action title, the parameter details (for example discount value, payment method, or total), a status badge reading Pending, Approved, or Rejected, an Approve button, and a Reject button.
6. WHEN the Cashier clicks Approve on a PENDING Proposal_Card, THE Chat_Store SHALL execute the action, set the status to APPROVED, and append a result message.
7. WHEN the Cashier clicks Reject on a PENDING Proposal_Card, THE Chat_Store SHALL set the status to REJECTED and SHALL NOT execute the action.
8. WHILE a Proposal_Card status is APPROVED or REJECTED, THE Proposal_Card SHALL hide the Approve and Reject buttons and SHALL display the status as text.
9. THE Chat_Copilot SHALL execute a Sensitive_Action only from an Approve click and never directly from a typed message.
10. WHEN the Cashier clicks Approve, THE Chat_Store SHALL re-validate the action against current cart and transaction data before executing it.
11. IF re-validation on Approve fails, THEN THE Chat_Store SHALL set the status to REJECTED, SHALL NOT execute the action, and SHALL append an error message that states the reason.
12. WHEN the Cashier approves an Order_Discount proposal, THE Chat_Store SHALL apply the discount through the Cart_Store.
13. WHEN the Cashier approves a clear cart proposal, THE Chat_Store SHALL reset the Cart_Store so that stock is restored.
14. WHEN the Cashier approves a void last transaction proposal, THE Chat_Store SHALL void the latest transaction through the Transaction_Store.
15. IF the Cashier sends "Void last transaction" and the Transaction_Store contains no transaction, THEN THE Chat_Copilot SHALL reply with a plain error message and SHALL NOT append a Proposal_Card.

### Requirement 9: Checkout from Chat

**User Story:** As a cashier, I want to check out from chat with an approval step, so that payment follows the same rules as the payment dialog.

#### Acceptance Criteria

1. WHEN the Cashier sends a cash checkout with a tendered amount (for example "Checkout with Cash $20") and validation passes, THE Chat_Copilot SHALL append a Proposal_Card with status PENDING showing the payment method, grand total, tendered amount, and change due in USD.
2. WHEN the Cashier sends a card or QR Pay checkout (for example "Pay with Card" or "Pay with QR Pay"), THE Chat_Copilot SHALL append a Proposal_Card with status PENDING showing the payment method and a single payment equal to the grand total.
3. WHEN the Cashier approves a checkout proposal, THE Chat_Store SHALL create the transaction through the Transaction_Store, clear the cart after checkout, keep stock deducted, and reply with the invoice ID in the format `INV-YYYYMMDD-NNN`.
4. IF the Cashier sends a checkout command with an empty cart, THEN THE Chat_Copilot SHALL reply with a plain chat error message that states the cart is empty and SHALL NOT append a Proposal_Card.
5. IF the Cashier sends a cash checkout with a tendered amount lower than the grand total, THEN THE Chat_Copilot SHALL reply with a plain chat error message that states the shortfall in USD and SHALL NOT append a Proposal_Card.
6. IF the Cashier sends a cash checkout without a tendered amount, THEN THE Chat_Copilot SHALL reply with a plain chat message that asks for the amount with an example command and SHALL NOT append a Proposal_Card.

### Requirement 10: Persistent Chat History

**User Story:** As a cashier, I want my chat history kept after a reload, so that I can review what I did in the shift.

#### Acceptance Criteria

1. THE Chat_Store SHALL persist Chat_Messages and Proposal_Cards to localStorage using the Zustand `persist` middleware.
2. WHEN the app loads and localStorage contains stored chat history, THE Chat_Store SHALL restore the Chat_Messages in their original order.
3. WHEN the Chat_Store rehydrates a Proposal_Card with status PENDING, THE Chat_Store SHALL set its status to REJECTED and its `expired` flag to true.
4. WHEN a Proposal_Card has `expired` set to true, THE Proposal_Card SHALL display an expired note from UI_Labels and SHALL hide the Approve and Reject buttons.
5. WHEN the Chat_Store rehydrates, THE Chat_View SHALL render Choice_Chips of earlier messages as disabled.
6. IF the stored chat data is malformed or does not match the expected shape, THEN THE Chat_Store SHALL start with an empty history and SHALL NOT throw an error.
7. WHEN the history exceeds 200 messages, THE Chat_Store SHALL discard the oldest messages so that 200 messages remain.
8. THE Chat_Store SHALL render without hydration mismatch warnings in the Next.js App Router.

### Requirement 11: Quick Chat Drawer and Mounting

**User Story:** As a cashier, I want to open the copilot beside the register, so that I can watch the cart change while I chat.

#### Acceptance Criteria

1. THE POS Register header in `pos-layout.tsx` SHALL render a Copilot_Button.
2. WHEN the Cashier clicks the Copilot_Button, THE Quick_Chat_Drawer SHALL slide in from the right and display the chat content.
3. WHILE the Quick_Chat_Drawer is open, THE POS Register SHALL display cart changes made through chat in real time.
4. WHEN the Cashier closes the Quick_Chat_Drawer, THE Quick_Chat_Drawer SHALL slide out and keep the chat history.
5. THE Quick_Chat_Drawer and the Chat_View SHALL share the same Chat_Store history.
6. THE `main-content.tsx` SHALL mount the Chat_View on the "Chat Copilot" page.

### Requirement 12: Chat Safety Steering File

**User Story:** As a developer, I want a steering file for chat safety, so that future changes keep the approval rules intact.

#### Acceptance Criteria

1. THE Chat_Steering_File SHALL exist at `.kiro/steering/chat-safety.md`.
2. THE Chat_Steering_File SHALL declare front matter with `inclusion: fileMatch` and a file match pattern that covers both `src/components/chat/**` and `src/lib/chat/**`.
3. THE Chat_Steering_File SHALL state that read and add-to-cart actions may execute directly.
4. THE Chat_Steering_File SHALL state that Order_Discount, checkout/pay, clear cart, and void transaction must go through a Proposal_Card with Approve and Reject from the Cashier first.

### Requirement 13: Quality, Isolation, and Build Health

**User Story:** As a developer, I want the feature isolated and the build clean, so that it ships without regressions.

#### Acceptance Criteria

1. THE Chat_Copilot SHALL display all text in English and take every user-visible string from UI_Labels constants.
2. THE Chat_Copilot SHALL provide accessible names on the input, send button, Approve button, Reject button, and Clear Chat button.
3. THE Chat_Copilot SHALL support keyboard operation of the input, Example_Chips, Choice_Chips, Approve button, and Reject button.
4. THE Chat_Copilot SHALL use no `any` type, no `@ts-ignore`, and no inline style.
5. THE Chat_Copilot SHALL place components in `src/components/chat/`, pure logic in `src/lib/chat/`, the store in `src/store/chat-store.ts`, and types in `src/types/`, with kebab-case file names and one component per file.
6. THE Chat_Copilot SHALL leave the files of the Shift & Reports view unchanged.
7. THE Chat_Copilot SHALL leave the files in `src/components/ui/` unchanged except through the shadcn CLI.
8. WHEN `npm run lint` runs on the project, THE project SHALL report zero errors.
9. WHEN `npm run build` runs on the project, THE project SHALL complete with exit code 0.
10. WHEN `npm run lint` and `npm run build` have run, THE implementer SHALL report their results.

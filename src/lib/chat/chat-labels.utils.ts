import { formatPrice } from "@/lib/utils"
import type { BusinessPreset } from "@/store/ui-store"

/**
 * All chat-visible strings. Error messages are keyed by plain string literals
 * (the EngineError `code` values) so this file does not depend on intent types.
 */

export const CHAT_LABELS = {
  title: "Kiro Chat",
  drawerTitle: "Ask Kiro",
  askKiroButton: "Ask Kiro",
  askKiroAriaLabel: "Open Ask Kiro",
  closeDrawer: "Close Ask Kiro",
  drawerDescription: "Type a command to control the register.",
  examplesButtonAriaLabel: "Show example commands",
  inputAriaLabel: "Message input",
  sendAriaLabel: "Send message",
  clearChat: "Clear Chat",
  clearChatAriaLabel: "Clear Chat",
  emptyStateTitle: "Trick or Order?",
  emptyStateHint: "Ready to run your register, even on Kiroween?",
  examplesAriaLabel: "Example commands",
  thinking: "Thinking…",
  cashierName: "You",
  assistantName: "Kiro",
  unrecognized: "I didn't understand that command. Try one of these:",
  choicePrompt: "Which one did you mean?",
  choiceAriaLabel: "Choose an option",
  choiceConfirmed: "Got it.",
  total: "Total",
  expiredNote: "Expired. This request was not approved before the chat was reloaded.",
} as const

export const PROPOSAL_LABELS = {
  approve: "Approve",
  reject: "Reject",
  approveAriaLabel: "Approve",
  rejectAriaLabel: "Reject",
  statusPending: "Pending",
  statusApproved: "Approved",
  statusRejected: "Rejected",
  expiredNote: "Expired. This request was not approved before the chat was reloaded.",
  needsApproval: "Needs your approval",
  titleOrderDiscount: "Apply order discount",
  titleCheckout: "Check out",
  titleClearCart: "Clear cart",
  titleVoidTransaction: "Void last transaction",
  discountValue: "Discount",
  paymentMethod: "Payment method",
  total: "Total",
  tendered: "Cash received",
  changeDue: "Change due",
  clearCartDetail: "All items will be removed from the cart.",
  voidDetail: "The most recent paid transaction will be marked as voided.",
} as const

/** Example commands per preset. Every product name exists in that preset's seed catalog. */
export const EXAMPLE_COMMANDS_BY_PRESET: Record<BusinessPreset, readonly string[]> = {
  fnb: [
    "add 2 espresso to table 4",
    "add 1 iced oat latte large",
    "stock of croissant",
    "discount 10%",
    "pay cash 50",
    "sales today",
  ],
  retail: [
    "add 2 cold brew bottle",
    "add 1 mixed nuts",
    "stock of granola bar",
    "discount 10%",
    "pay cash 50",
    "sales today",
  ],
}

export const INPUT_PLACEHOLDER_BY_PRESET: Record<BusinessPreset, string> = {
  fnb: "Ask Kiro… e.g. add 2 espresso to table 4",
  retail: "Ask Kiro… e.g. add 2 cold brew bottle",
}

export function getExampleCommands(preset: BusinessPreset): readonly string[] {
  return EXAMPLE_COMMANDS_BY_PRESET[preset]
}

export const APPROVAL_LABELS = {
  /** Result messages after a successful approval. */
  discountApplied: "Order discount applied.",
  cartCleared: "Cart cleared.",
  voided: "Last transaction voided. Stock restored.",
  /** Failure reasons shown when approval re-validation fails. */
  discountCartChanged: "The discount could not be applied because the cart changed.",
  checkoutFailedEmptyCart: "Checkout failed because the cart is empty.",
  checkoutFailedCartChanged: "Checkout failed because the cart changed.",
  checkoutFailedShortfall: "Checkout failed because the cash received no longer covers the total.",
  clearFailedEmptyCart: "Cart was not cleared because it is already empty.",
  voidFailedNoTransaction: "Void failed because there is no paid transaction to void.",
  voidFailedChanged: "Void failed because the last paid transaction is no longer the one proposed.",
  checkoutFailedNoPayment: "Checkout failed because the payment details are missing.",
  actionFailed: "That action could not be completed. Nothing was changed.",
  rejected: "Request rejected. Nothing was changed.",
  /** Result messages after a successful approval, with the details that matter. */
  checkoutApproved: (invoiceId: string): string => `Payment complete. Invoice ${invoiceId}.`,
  /** Prefix for the assistant message that explains a failed approval. */
  approvalFailed: (reason: string): string => `Approval failed. ${reason}`,
} as const

/** Static EngineError messages keyed by error code. */
export const ENGINE_ERROR_MESSAGES: Record<string, string> = {
  "invalid-quantity": "Quantity must be a whole number of 1 or more.",
  "table-not-allowed-retail": "Tables are only available in the F&B preset.",
  "product-not-found": "I couldn't find a matching product.",
  "empty-cart": "The cart is already empty, so there is nothing to clear.",
  "empty-cart-hold": "The cart is empty, so there is nothing to hold.",
  "no-transactions": "There are no transactions to void.",
  "cart-empty-checkout": "The cart is empty. Add items before checking out.",
  "cash-amount-missing": "How much cash was received? For example: pay cash 50",
  unrecognized: CHAT_LABELS.unrecognized,
}

/** Parameterized EngineError messages. */
export const ENGINE_ERROR_FORMATTERS = {
  invalidTable: (min: number, max: number): string =>
    `Table number must be between ${min} and ${max}.`,
  outOfStock: (productName: string): string => `${productName} is out of stock.`,
  insufficientStock: (productName: string, available: number): string =>
    `Only ${available} of ${productName} left in stock.`,
  notInCart: (productPhrase: string): string => `"${productPhrase}" is not in the cart.`,
  cashShortfall: (shortfall: number): string =>
    `Cash received is short by ${formatPrice(shortfall)}.`,
} as const

export const RESULT_LABELS = {
  itemsAdded: "Added to cart",
  itemRemoved: "Removed from cart",
  quantitySet: "Quantity updated",
  stockCheck: "Stock",
  searchResults: "Search results",
  salesSummary: "Sales today",
  cartContents: "Cart",
  cartEmpty: "The cart is empty.",
  noSearchResults: "No products found.",
  billHeld: "Bill held",
  presetSwitched: "Preset switched",
  themeSwitched: "Theme switched",
  checkoutComplete: "Payment complete",
  invoice: "Invoice",
  transactions: "Transactions",
  grandTotal: "Grand Total",
  productAdded: "Product added",
  productRestocked: "Stock updated",
  stockLabel: "Stock",
} as const

/** Assistant reply texts for Direct_Actions and choice flows. */
export const REPLY_LABELS = {
  added: "Added to cart.",
  removed: "Removed from cart.",
  quantityUpdated: "Quantity updated.",
  billHeld: "Bill held.",
  holdFnbOnly: "Holding bills is only available in the F&B preset.",
  cartContents: "Here is what's in the cart.",
  salesSummary: "Here is today's sales summary.",
  variantPrompt: "Which variant would you like?",
  choiceFailed: "I couldn't apply that choice. Please send the command again.",
  genericError: "Something went wrong. Nothing was changed.",
  stockCheck: (name: string, stock: number): string => `${name}: ${stock} in stock.`,
  searchSummary: (count: number): string =>
    count === 1 ? "Found 1 product." : `Found ${count} products.`,
  presetSwitched: (label: string): string => `Switched to ${label}. The cart was reset.`,
  presetAlready: (label: string): string => `Already using ${label}.`,
  themeSwitched: (label: string): string => `Theme set to ${label}.`,
  tableLabel: (n: number): string => `Table ${n}`,
  unrecognizedWithExamples: (examples: readonly string[]): string =>
    `${CHAT_LABELS.unrecognized}\n${examples.map((e) => `• ${e}`).join("\n")}`,
} as const

/** Labels for the real-AI path (/api/chat) and its status badge. */
export const AI_LABELS = {
  badgeLocal: "Local Engine",
  badgeAiFallbackModel: "AI",
  badgeAriaLabel: (label: string): string => `Chat engine: ${label}`,
  settingsTitle: "Kiro Chat Engine",
  settingsActive:
    "Real AI is on. Free-form questions go to the model, and sensitive actions still need your approval on a Proposal Card.",
  settingsLocal:
    "No AI key is set, so Kiro Chat uses the built-in local command engine. Everything works offline.",
  settingsUnknown: "Checking the chat engine…",
  /** Plain replies when an AI action cannot be applied. Nothing is changed. */
  invalidAction: "I couldn't apply that. Nothing was changed.",
  unknownProduct: "I couldn't find that product in the catalog. Nothing was changed.",
  needsVariant: (productName: string): string => `Which variant of ${productName} would you like?`,
  unknownVariant: (productName: string): string =>
    `That variant of ${productName} doesn't exist. Nothing was changed.`,
  invalidQuantity: "Quantity must be a whole number of 1 or more.",
  invalidDiscount: "That discount value is not valid. Nothing was changed.",
  discountEmptyCart: "The cart is empty. Add items before applying a discount.",
  invalidPayment: "That payment method is not valid. Nothing was changed.",
  invalidProduct: "The product details are not valid. Nothing was changed.",
  duplicateProduct: (name: string): string => `${name} already exists in this catalog.`,
  productAdded: "Product added to the catalog.",
  productRestocked: "Stock updated.",
} as const

export const THEME_NAMES: Record<"light" | "dark", string> = {
  light: "Light",
  dark: "Dark Kiroween",
}

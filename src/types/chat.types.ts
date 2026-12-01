export type ChatRole = "cashier" | "assistant"

export type ProposalStatus = "PENDING" | "APPROVED" | "REJECTED"

export type ProposalKind =
  | "order-discount"
  | "checkout"
  | "clear-cart"
  | "void-transaction"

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
  /** Reason shown when an approval failed re-validation (status REJECTED). */
  failureReason?: string
  createdAt: string
}

export interface ChoiceOption {
  /** productId or variantId */
  id: string
  label: string
  confidence: number
}

export interface ChoicePrompt {
  id: string
  options: ChoiceOption[]
  resolved: boolean
  /** Original command, re-run once a choice is made. */
  pendingCommand: string
  pendingKind: "product" | "variant"
}

export type ResultCardKind =
  | "items-added"
  | "item-removed"
  | "quantity-set"
  | "stock-check"
  | "product-search"
  | "sales-summary"
  | "cart-contents"
  | "hold-confirmed"
  | "preset-switched"
  | "theme-switched"
  | "checkout-confirmed"
  | "discount-applied"
  | "cart-cleared"
  | "transaction-voided"
  | "product-added"
  | "product-restocked"

export interface ResultCardData {
  kind: ResultCardKind
  lines: string[]
  grandTotal?: number
}

/** What the assistant says back, before ids and timestamps are attached. */
export interface ReplyDraft {
  text: string
  resultCard?: ResultCardData
  choiceOptions?: ChoiceOption[]
  choiceKind?: "product" | "variant"
  proposal?: { kind: ProposalKind; title: string; params: ProposalParams }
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

import { create } from "zustand"
import { persist } from "zustand/middleware"
import { getAppConfig } from "@/lib/app-registry"
import { executeAiAction } from "@/lib/chat/ai-action-executor"
import { requestAiReply } from "@/lib/chat/ai-chat-client"
import { buildAiContext, buildAiHistory } from "@/lib/chat/ai-context.utils"
import {
  APPROVAL_LABELS,
  getExampleCommands,
  PROPOSAL_LABELS,
  REPLY_LABELS,
  THEME_NAMES,
} from "@/lib/chat/chat-labels.utils"
import {
  resolveClause,
  rewriteCommandWithChoice,
} from "@/lib/chat/clause-resolution.utils"
import { describeEngineError } from "@/lib/chat/engine-error-reply.utils"
import { matchConfidence, normalize } from "@/lib/chat/fuzzy-match.utils"
import {
  MIN_MATCH_CONFIDENCE,
  matchProduct,
  parseCommand,
} from "@/lib/chat/pos-command-engine"
import {
  buildCartClearedCard,
  buildCartContentsCard,
  buildCheckoutConfirmedCard,
  buildDiscountAppliedCard,
  buildHoldConfirmedCard,
  buildItemRemovedCard,
  buildItemsAddedCard,
  buildPresetSwitchedCard,
  buildProductSearchCard,
  buildQuantitySetCard,
  buildSalesSummaryCard,
  buildStockCheckCard,
  buildThemeSwitchedCard,
  buildTransactionVoidedCard,
  type AddedLine,
} from "@/lib/chat/result-card.builders"
import { canConfirm, computeChange } from "@/lib/payment.utils"
import { PRESET_LABELS } from "@/lib/checkout-labels.utils"
import { roundHalfUp } from "@/lib/money.utils"
import { useCartStore } from "@/store/cart-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useHeldBillsStore } from "@/store/held-bills-store"
import { useTransactionStore } from "@/store/transaction-store"
import { useUiStore } from "@/store/ui-store"
import type { AiAction } from "@/types/ai-chat.types"
import type {
  ChatMessage,
  ChatRole,
  ChoiceOption,
  ChoicePrompt,
  ProposalCard,
  ProposalKind,
  ProposalParams,
  ReplyDraft,
  ResultCardData,
} from "@/types/chat.types"
import type { EngineError, EngineSnapshot, Intent, ParseResult } from "@/types/intent.types"
import type { CartItem, OrderConfig, Product } from "@/types/pos.types"
import type { PaymentLine } from "@/types/transaction.types"

export const PROCESSING_DELAY_MS = 300
export const MAX_MESSAGES = 200
export const CHAT_STORAGE_NAME = "kiro-pos-chat"

interface PersistedChat {
  messages: ChatMessage[]
  proposals: ProposalCard[]
}

function capMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages.length > MAX_MESSAGES ? messages.slice(messages.length - MAX_MESSAGES) : messages
}

// ── Persistence: validation and expiry ───────────────────────────────────────

const PROPOSAL_KINDS: readonly string[] = ["order-discount", "checkout", "clear-cart", "void-transaction"]
const PROPOSAL_STATUSES: readonly string[] = ["PENDING", "APPROVED", "REJECTED"]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function sanitizePrompt(value: unknown): ChoicePrompt | null {
  if (!isRecord(value)) return null
  const { id, options, pendingCommand, pendingKind } = value
  if (typeof id !== "string" || typeof pendingCommand !== "string") return null
  if (pendingKind !== "product" && pendingKind !== "variant") return null
  if (!Array.isArray(options)) return null
  const cleaned: ChoiceOption[] = []
  for (const o of options) {
    if (
      isRecord(o) &&
      typeof o.id === "string" &&
      typeof o.label === "string" &&
      typeof o.confidence === "number"
    ) {
      cleaned.push({ id: o.id, label: o.label, confidence: o.confidence })
    }
  }
  // Old prompts cannot be answered after a reload.
  return { id, options: cleaned, resolved: true, pendingCommand, pendingKind }
}

function sanitizeMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)) return null
  const { id, role, text, createdAt, resultCard, proposalId, choicePrompt } = value
  if (typeof id !== "string" || typeof text !== "string" || typeof createdAt !== "string") return null
  if (role !== "cashier" && role !== "assistant") return null
  const message: ChatMessage = { id, role, text, createdAt }
  if (isRecord(resultCard) && typeof resultCard.kind === "string" && Array.isArray(resultCard.lines)) {
    message.resultCard = resultCard as unknown as ResultCardData
  }
  if (typeof proposalId === "string") message.proposalId = proposalId
  if (choicePrompt !== undefined) {
    const prompt = sanitizePrompt(choicePrompt)
    if (prompt) message.choicePrompt = prompt
  }
  return message
}

function sanitizeProposal(value: unknown): ProposalCard | null {
  if (!isRecord(value)) return null
  const { id, kind, title, params, status, createdAt, failureReason, expired } = value
  if (typeof id !== "string" || typeof title !== "string" || typeof createdAt !== "string") return null
  if (typeof kind !== "string" || !PROPOSAL_KINDS.includes(kind)) return null
  if (typeof status !== "string" || !PROPOSAL_STATUSES.includes(status)) return null
  const pending = status === "PENDING"
  return {
    id,
    kind: kind as ProposalKind,
    title,
    params: isRecord(params) ? (params as ProposalParams) : {},
    // A pending proposal cannot be approved after a reload.
    status: pending ? "REJECTED" : (status as ProposalCard["status"]),
    expired: pending ? true : expired === true,
    ...(typeof failureReason === "string" ? { failureReason } : {}),
    createdAt,
  }
}

/** Never throws: anything malformed falls back to empty history. */
function readPersistedChat(persisted: unknown): PersistedChat {
  try {
    if (!isRecord(persisted)) return { messages: [], proposals: [] }
    const rawMessages: unknown[] = Array.isArray(persisted.messages) ? persisted.messages : []
    const rawProposals: unknown[] = Array.isArray(persisted.proposals) ? persisted.proposals : []
    const messages: ChatMessage[] = []
    for (const m of rawMessages) {
      const clean = sanitizeMessage(m)
      if (clean) messages.push(clean)
    }
    const proposals: ProposalCard[] = []
    for (const p of rawProposals) {
      const clean = sanitizeProposal(p)
      if (clean) proposals.push(clean)
    }
    return { messages: capMessages(messages), proposals }
  } catch {
    return { messages: [], proposals: [] }
  }
}

interface ChatState {
  messages: ChatMessage[]
  proposals: ProposalCard[]
  processing: boolean
  /** True once persisted history has been read (or failed to read). Not persisted. */
  hasHydrated: boolean

  submitMessage: (text: string) => void
  selectChoice: (messageId: string, optionId: string) => void
  approveProposal: (proposalId: string) => void
  rejectProposal: (proposalId: string) => void
  clearChat: () => void
  /** True while the Dark-mode pumpkin burn animation runs. Submits are locked meanwhile. Not persisted. */
  isBurning: boolean
  /** Plays the burn animation, then clears the chat after BURN_DURATION_MS. */
  burnAndClearChat: () => void
}

/** How long the pumpkin flame and parchment burn run before the chat is cleared. */
export const BURN_DURATION_MS = 880

let pendingReplies = 0

function makeId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function makeMessage(role: ChatRole, text: string, extra?: Partial<ChatMessage>): ChatMessage {
  return { id: makeId(), role, text, createdAt: new Date().toISOString(), ...extra }
}

function resolvePrompts(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((m) =>
    m.choicePrompt && !m.choicePrompt.resolved
      ? { ...m, choicePrompt: { ...m.choicePrompt, resolved: true } }
      : m
  )
}

// ── Snapshot ─────────────────────────────────────────────────────────────────

function isToday(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString()
}

function buildSnapshot(): EngineSnapshot {
  const preset = useUiStore.getState().preset
  const cart = useCartStore.getState()
  const { transactions } = useTransactionStore.getState()
  const paid = transactions.filter((t) => t.status === "PAID")
  return {
    preset,
    products: useCatalogStore.getState().allProducts.filter((p) => p.preset === preset),
    cartItems: cart.items,
    orderConfig: cart.orderConfig,
    heldBillsCount: useHeldBillsStore.getState().heldBills.length,
    transactionsToday: transactions.filter((t) => isToday(t.timestamp)),
    lastTransaction: paid.length > 0 ? paid[paid.length - 1] : null,
    hasPaidTransaction: paid.length > 0,
    grandTotal: cart.getTotals(preset).grandTotal,
  }
}

function lineName(product: Product, variantName?: string): string {
  return variantName ? `${product.name} (${variantName})` : product.name
}

function findCartItem(phrase: string, items: CartItem[]): CartItem | null {
  let best: CartItem | null = null
  let bestScore = 0
  for (const item of items) {
    const score = matchConfidence(phrase, item.name)
    if (score > bestScore) {
      best = item
      bestScore = score
    }
  }
  return best && bestScore >= MIN_MATCH_CONFIDENCE ? best : null
}

function currentStock(productId: string): number {
  const product = useCatalogStore.getState().allProducts.find((p) => p.id === productId)
  return product ? product.stock : 0
}

// ── Direct_Actions ───────────────────────────────────────────────────────────

function runAddItems(
  clauses: Extract<Intent, { type: "add-items" }>["clauses"],
  snapshot: EngineSnapshot
): ReplyDraft {
  interface PlannedAdd {
    product: Product
    variantId?: string
    variantName?: string
    quantity: number
    note?: string
  }

  // Plan first so a failing clause never leaves a half-applied command.
  const remaining = new Map<string, number>()
  const plan: PlannedAdd[] = []
  const clampNotes: string[] = []
  for (const clause of clauses) {
    const resolution = resolveClause(clause, snapshot.products)
    if (!resolution.ok) return errorDraft(resolution.error)
    const { product, variant } = resolution
    const available = remaining.get(product.id) ?? product.stock
    if (available <= 0) return errorDraft({ code: "out-of-stock", productName: product.name })
    const quantity = Math.min(clause.quantity, available)
    if (quantity < clause.quantity) {
      clampNotes.push(
        describeEngineError({
          code: "insufficient-stock",
          productName: product.name,
          available,
        })
      )
    }
    remaining.set(product.id, available - quantity)
    plan.push({
      product,
      variantId: variant?.id,
      variantName: variant?.name,
      quantity,
      note: clause.note,
    })
  }

  const tableNumber = clauses.find((c) => c.tableNumber !== undefined)?.tableNumber
  const cart = useCartStore.getState()
  if (tableNumber !== undefined) {
    if (cart.orderConfig.type === "takeaway") cart.setOrderType("dine-in")
    cart.setTableNumber(tableNumber)
  }

  const added: AddedLine[] = []
  for (const step of plan) {
    for (let i = 0; i < step.quantity; i++) {
      useCartStore.getState().addItem(step.product, step.variantId)
    }
    if (step.note && getAppConfig(snapshot.preset).features.kitchenTicket) {
      useCartStore.getState().setNote(step.product.id, step.variantId, step.note)
    }
    added.push({
      name: lineName(step.product, step.variantName),
      quantity: step.quantity,
      ...(step.note && getAppConfig(snapshot.preset).features.kitchenTicket ? { note: step.note } : {}),
    })
  }

  const grandTotal = useCartStore.getState().getTotals(snapshot.preset).grandTotal
  return {
    text: [REPLY_LABELS.added, ...clampNotes].join("\n"),
    resultCard: buildItemsAddedCard(added, grandTotal),
  }
}

function runRemove(phrase: string): ReplyDraft {
  const item = findCartItem(phrase, useCartStore.getState().items)
  if (!item) return errorDraft({ code: "not-in-cart", productPhrase: phrase })
  useCartStore.getState().removeItem(item.productId, item.variantId)
  return {
    text: REPLY_LABELS.removed,
    resultCard: buildItemRemovedCard(item.name, item.quantity),
  }
}

function runSetQuantity(phrase: string, quantity: number, snapshot: EngineSnapshot): ReplyDraft {
  const item = findCartItem(phrase, useCartStore.getState().items)
  if (!item) return errorDraft({ code: "not-in-cart", productPhrase: phrase })

  const notes: string[] = []
  let target = quantity
  if (quantity > item.quantity) {
    const available = currentStock(item.productId)
    const wanted = quantity - item.quantity
    if (wanted > available) {
      target = item.quantity + available
      const productName =
        useCatalogStore.getState().allProducts.find((p) => p.id === item.productId)?.name ??
        item.name
      notes.push(
        describeEngineError({ code: "insufficient-stock", productName, available })
      )
    }
    for (let i = item.quantity; i < target; i++) {
      useCartStore.getState().incrementItem(item.productId, item.variantId)
    }
  } else {
    for (let i = item.quantity; i > target; i--) {
      useCartStore.getState().decrementItem(item.productId, item.variantId)
    }
  }

  const grandTotal = useCartStore.getState().getTotals(snapshot.preset).grandTotal
  return {
    text: [REPLY_LABELS.quantityUpdated, ...notes].join("\n"),
    resultCard: buildQuantitySetCard(item.name, target, grandTotal),
  }
}

function runHold(tableLabel: string, snapshot: EngineSnapshot): ReplyDraft {
  if (!getAppConfig(snapshot.preset).features.tables) return { text: REPLY_LABELS.holdFnbOnly }
  const cart = useCartStore.getState()
  const digits = tableLabel.match(/\d+/)
  const parsedTable = digits ? Number(digits[0]) : undefined
  const config: OrderConfig = { ...cart.orderConfig }
  if (parsedTable !== undefined && parsedTable >= 1 && parsedTable <= 12) {
    config.type = "dine-in"
    config.tableNumber = parsedTable
  }
  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0)
  useHeldBillsStore.getState().addHeldBill(cart.items, config, snapshot.preset)
  // Held items stay deducted from stock, so clear without restoring.
  useCartStore.getState().clearAfterCheckout()
  const label =
    config.tableNumber !== undefined
      ? REPLY_LABELS.tableLabel(config.tableNumber)
      : tableLabel || PRESET_LABELS.fnb
  return { text: REPLY_LABELS.billHeld, resultCard: buildHoldConfirmedCard(label, itemCount) }
}

function runStockCheck(phrase: string, snapshot: EngineSnapshot): ReplyDraft {
  const resolved = matchProduct(phrase, snapshot.products)
  if (!resolved.ok) return errorDraft(resolved.error)
  const { product } = resolved
  return {
    text: REPLY_LABELS.stockCheck(product.name, product.stock),
    resultCard: buildStockCheckCard(product.name, product.stock),
  }
}

function runSearch(query: string, snapshot: EngineSnapshot): ReplyDraft {
  const q = normalize(query)
  const hits = snapshot.products
    .filter(
      (p) =>
        normalize(p.name).includes(q) ||
        normalize(p.category).includes(q) ||
        matchConfidence(query, p.name) >= 0.8
    )
    .map((p) => ({ name: p.name, price: p.basePrice }))
  return { text: REPLY_LABELS.searchSummary(hits.length), resultCard: buildProductSearchCard(hits) }
}

function runSalesSummary(snapshot: EngineSnapshot): ReplyDraft {
  // Voided sales are not sales, so only PAID transactions count.
  const paidToday = snapshot.transactionsToday.filter((t) => t.status === "PAID")
  const total = roundHalfUp(paidToday.reduce((sum, t) => sum + t.totals.grandTotal, 0))
  return {
    text: REPLY_LABELS.salesSummary,
    resultCard: buildSalesSummaryCard(paidToday.length, total),
  }
}

function runCartContents(snapshot: EngineSnapshot): ReplyDraft {
  return {
    text: REPLY_LABELS.cartContents,
    resultCard: buildCartContentsCard(snapshot.cartItems, snapshot.grandTotal),
  }
}

function runSwitchPreset(preset: "fnb" | "retail"): ReplyDraft {
  const label = PRESET_LABELS[preset]
  if (useUiStore.getState().preset === preset) {
    return { text: REPLY_LABELS.presetAlready(label) }
  }
  // Same sequence the register runs on a preset change: restore stock, resync catalog.
  useCartStore.getState().reset()
  useUiStore.getState().setPreset(preset)
  useCatalogStore.getState().syncPreset(preset)
  return { text: REPLY_LABELS.presetSwitched(label), resultCard: buildPresetSwitchedCard(label) }
}

function runSwitchTheme(theme: "light" | "dark"): ReplyDraft {
  useUiStore.getState().setTheme(theme)
  const label = THEME_NAMES[theme]
  return { text: REPLY_LABELS.themeSwitched(label), resultCard: buildThemeSwitchedCard(label) }
}

// ── Sensitive_Actions: proposals only, never executed here ───────────────────

function proposalDraft(intent: Intent, snapshot: EngineSnapshot): ReplyDraft | null {
  const text = PROPOSAL_LABELS.needsApproval
  switch (intent.type) {
    case "order-discount":
      return {
        text,
        proposal: {
          kind: "order-discount",
          title: PROPOSAL_LABELS.titleOrderDiscount,
          params: { discount: { ...intent.discount } },
        },
      }
    case "checkout": {
      const params: ProposalParams = { method: intent.method, grandTotal: snapshot.grandTotal }
      if (intent.method === "Cash" && intent.tendered !== undefined) {
        params.tendered = intent.tendered
        params.changeDue = roundHalfUp(intent.tendered - snapshot.grandTotal)
      }
      return {
        text,
        proposal: { kind: "checkout", title: PROPOSAL_LABELS.titleCheckout, params },
      }
    }
    case "clear-cart":
      return {
        text,
        proposal: { kind: "clear-cart", title: PROPOSAL_LABELS.titleClearCart, params: {} },
      }
    case "void-transaction":
      return {
        text,
        proposal: {
          kind: "void-transaction",
          title: PROPOSAL_LABELS.titleVoidTransaction,
          params: snapshot.lastTransaction
            ? { transactionId: snapshot.lastTransaction.id }
            : {},
        },
      }
    default:
      return null
  }
}

// ── Reply construction ───────────────────────────────────────────────────────

function errorDraft(error: EngineError): ReplyDraft {
  switch (error.code) {
    case "ambiguous-product":
      return {
        text: describeEngineError(error),
        choiceOptions: error.options,
        choiceKind: "product",
      }
    case "needs-variant":
      return {
        text: REPLY_LABELS.variantPrompt,
        choiceOptions: error.options,
        choiceKind: "variant",
      }
    case "unrecognized":
      return { text: REPLY_LABELS.unrecognizedWithExamples(getExampleCommands(useUiStore.getState().preset)) }
    default:
      return { text: describeEngineError(error) }
  }
}

function runIntent(parsed: ParseResult, snapshot: EngineSnapshot): ReplyDraft {
  const { intent, error } = parsed

  if (error) {
    // Over-stock requests are clamped, not rejected (the engine reports the first shortfall).
    if (error.code === "insufficient-stock" && intent.type === "add-items") {
      return runAddItems(intent.clauses, snapshot)
    }
    return errorDraft(error)
  }

  switch (intent.type) {
    case "add-items":
      return runAddItems(intent.clauses, snapshot)
    case "remove-item":
      return runRemove(intent.productPhrase)
    case "set-quantity":
      return runSetQuantity(intent.productPhrase, intent.quantity, snapshot)
    case "hold-bill":
      return runHold(intent.tableLabel, snapshot)
    case "stock-check":
      return runStockCheck(intent.productPhrase, snapshot)
    case "product-search":
      return runSearch(intent.query, snapshot)
    case "sales-summary":
      return runSalesSummary(snapshot)
    case "cart-contents":
      return runCartContents(snapshot)
    case "switch-preset":
      return runSwitchPreset(intent.preset)
    case "switch-theme":
      return runSwitchTheme(intent.theme)
    case "unrecognized":
      return { text: REPLY_LABELS.unrecognizedWithExamples(getExampleCommands(useUiStore.getState().preset)) }
    default:
      return proposalDraft(intent, snapshot) ?? { text: REPLY_LABELS.genericError }
  }
}

/** Turns a draft into the assistant message (plus a proposal when requested). */
function commitDraft(
  draft: ReplyDraft,
  pendingCommand: string
): { message: ChatMessage; proposal?: ProposalCard } {
  const now = new Date().toISOString()
  let proposal: ProposalCard | undefined
  if (draft.proposal) {
    proposal = {
      id: makeId(),
      kind: draft.proposal.kind,
      title: draft.proposal.title,
      params: draft.proposal.params,
      status: "PENDING",
      expired: false,
      createdAt: now,
    }
  }
  let choicePrompt: ChoicePrompt | undefined
  if (draft.choiceOptions && draft.choiceKind) {
    choicePrompt = {
      id: makeId(),
      options: draft.choiceOptions,
      resolved: false,
      pendingCommand,
      pendingKind: draft.choiceKind,
    }
  }
  const message = makeMessage("assistant", draft.text, {
    ...(draft.resultCard ? { resultCard: draft.resultCard } : {}),
    ...(proposal ? { proposalId: proposal.id } : {}),
    ...(choicePrompt ? { choicePrompt } : {}),
  })
  return { message, proposal }
}

function safeRun(parsed: ParseResult, snapshot: EngineSnapshot): ReplyDraft {
  try {
    return runIntent(parsed, snapshot)
  } catch {
    return { text: REPLY_LABELS.genericError }
  }
}

// ── Sensitive_Actions: executed only from approveProposal ────────────────────

type ApprovalOutcome = { ok: true; draft: ReplyDraft } | { ok: false; reason: string }

function fail(reason: string): ApprovalOutcome {
  return { ok: false, reason }
}

function executeDiscount(proposal: ProposalCard): ApprovalOutcome {
  const discount = proposal.params.discount
  if (!discount) return fail(APPROVAL_LABELS.actionFailed)
  const cart = useCartStore.getState()
  if (cart.items.length === 0) return fail(APPROVAL_LABELS.discountCartChanged)
  if (!cart.setOrderDiscount({ ...discount })) {
    return fail(APPROVAL_LABELS.discountCartChanged)
  }
  const preset = useUiStore.getState().preset
  const grandTotal = useCartStore.getState().getTotals(preset).grandTotal
  return {
    ok: true,
    draft: {
      text: APPROVAL_LABELS.discountApplied,
      resultCard: buildDiscountAppliedCard(discount, grandTotal),
    },
  }
}

function executeCheckout(proposal: ProposalCard): ApprovalOutcome {
  const method = proposal.params.method
  if (!method) return fail(APPROVAL_LABELS.checkoutFailedNoPayment)

  const preset = useUiStore.getState().preset
  const cart = useCartStore.getState()
  if (cart.items.length === 0) return fail(APPROVAL_LABELS.checkoutFailedEmptyCart)

  const totals = cart.getTotals(preset)
  const grandTotal = totals.grandTotal
  if (
    proposal.params.grandTotal !== undefined &&
    proposal.params.grandTotal !== grandTotal
  ) {
    return fail(APPROVAL_LABELS.checkoutFailedCartChanged)
  }

  // Same payment lines the payment modal builds for a single-method payment.
  let lines: PaymentLine[]
  if (method === "Cash") {
    const tendered = proposal.params.tendered
    if (tendered === undefined) return fail(APPROVAL_LABELS.checkoutFailedNoPayment)
    lines = [{ method: "Cash", amount: tendered }]
  } else {
    if (grandTotal <= 0) return fail(APPROVAL_LABELS.checkoutFailedCartChanged)
    lines = [{ method, amount: grandTotal }]
  }
  if (!canConfirm(grandTotal, lines)) return fail(APPROVAL_LABELS.checkoutFailedShortfall)

  const { orderConfig, items } = cart
  const tableNumber =
    getAppConfig(preset).features.tables && orderConfig.type === "dine-in" ? orderConfig.tableNumber : undefined
  const transaction = useTransactionStore.getState().addTransaction({
    preset,
    orderType: orderConfig.type,
    tableNumber,
    items: items.map((i) => ({ ...i })),
    totals,
    paymentParts: lines,
    changeAmount: computeChange(grandTotal, lines),
  })
  // Stock stays deducted on checkout.
  useCartStore.getState().clearAfterCheckout()
  return {
    ok: true,
    draft: {
      text: APPROVAL_LABELS.checkoutApproved(transaction.id),
      resultCard: buildCheckoutConfirmedCard(transaction.id, method, grandTotal),
    },
  }
}

function executeClearCart(): ApprovalOutcome {
  if (useCartStore.getState().items.length === 0) {
    return fail(APPROVAL_LABELS.clearFailedEmptyCart)
  }
  useCartStore.getState().reset()
  return { ok: true, draft: { text: APPROVAL_LABELS.cartCleared, resultCard: buildCartClearedCard() } }
}

function executeVoid(proposal: ProposalCard): ApprovalOutcome {
  const { transactions } = useTransactionStore.getState()
  const lastPaid = [...transactions].reverse().find((t) => t.status === "PAID")
  if (!lastPaid) return fail(APPROVAL_LABELS.voidFailedNoTransaction)
  if (proposal.params.transactionId && proposal.params.transactionId !== lastPaid.id) {
    return fail(APPROVAL_LABELS.voidFailedChanged)
  }
  const voided = useTransactionStore.getState().voidLastTransaction()
  if (!voided) return fail(APPROVAL_LABELS.voidFailedNoTransaction)
  // Stock is tracked per product; the cart is left alone.
  for (const item of voided.items) {
    useCatalogStore.getState().restoreStock(item.productId, item.quantity)
  }
  return {
    ok: true,
    draft: {
      text: APPROVAL_LABELS.voided,
      resultCard: buildTransactionVoidedCard(voided.id, voided.totals.grandTotal),
    },
  }
}

function executeProposal(proposal: ProposalCard): ApprovalOutcome {
  try {
    switch (proposal.kind) {
      case "order-discount":
        return executeDiscount(proposal)
      case "checkout":
        return executeCheckout(proposal)
      case "clear-cart":
        return executeClearCart()
      case "void-transaction":
        return executeVoid(proposal)
    }
  } catch {
    return fail(APPROVAL_LABELS.actionFailed)
  }
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => {
  /** Runs a command against the live stores and appends the assistant reply. */
  const respond = (command: string, parsed: ParseResult, snapshot: EngineSnapshot): void => {
    const { message, proposal } = commitDraft(safeRun(parsed, snapshot), command)
    set((state) => ({
      messages: capMessages([...state.messages, message]),
      proposals: proposal ? [...state.proposals, proposal] : state.proposals,
    }))
  }

  /**
   * Applies a validated AI reply. `propose_*` actions only create PENDING proposals,
   * exactly like typed sensitive commands. They run later from approveProposal.
   */
  const respondAi = (
    aiReply: string,
    action: AiAction | null,
    snapshot: EngineSnapshot
  ): void => {
    const execution = executeAiAction(action, aiReply, snapshot)
    const draft =
      execution.kind === "draft"
        ? execution.draft
        : safeRun({ intent: execution.intent }, snapshot)
    const { message, proposal } = commitDraft(draft, "")
    set((state) => ({
      messages: capMessages([...state.messages, message]),
      proposals: proposal ? [...state.proposals, proposal] : state.proposals,
    }))
  }

  return {
    messages: [],
    proposals: [],
    processing: false,
    hasHydrated: false,
    isBurning: false,

    submitMessage: (text) => {
      const trimmed = text.trim()
      if (trimmed.length === 0 || get().isBurning) return

      // History is the conversation before this message.
      const history = buildAiHistory(get().messages)
      pendingReplies += 1
      set((state) => ({
        messages: capMessages([...resolvePrompts(state.messages), makeMessage("cashier", trimmed)]),
        processing: true,
      }))

      const minDelay = new Promise<void>((resolve) => setTimeout(resolve, PROCESSING_DELAY_MS))
      void (async () => {
        try {
          // Real AI first. Any failure (no key, network, timeout, bad JSON) resolves to a fallback.
          const [ai] = await Promise.all([
            requestAiReply(trimmed, history, buildAiContext(buildSnapshot())),
            minDelay,
          ])
          // The cart may have changed while waiting, so read the stores again.
          const snapshot = buildSnapshot()
          if (!ai.fallback) {
            respondAi(ai.reply, ai.action, snapshot)
          } else {
            respond(trimmed, parseCommand(trimmed, snapshot), snapshot)
          }
        } catch {
          // Last resort: the local engine never depends on the network.
          try {
            const snapshot = buildSnapshot()
            respond(trimmed, parseCommand(trimmed, snapshot), snapshot)
          } catch {
            const { message } = commitDraft({ text: REPLY_LABELS.genericError }, trimmed)
            set((state) => ({ messages: capMessages([...state.messages, message]) }))
          }
        } finally {
          pendingReplies -= 1
          set({ processing: pendingReplies > 0 })
        }
      })()
    },

    selectChoice: (messageId, optionId) => {
      const message = get().messages.find((m) => m.id === messageId)
      const prompt = message?.choicePrompt
      if (!prompt || prompt.resolved) return
      const option = prompt.options.find((o) => o.id === optionId)
      if (!option) return

      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === messageId && m.choicePrompt
            ? { ...m, choicePrompt: { ...m.choicePrompt, resolved: true } }
            : m
        ),
      }))

      const snapshot = buildSnapshot()
      const original = parseCommand(prompt.pendingCommand, snapshot)
      const rewritten = rewriteCommandWithChoice(
        prompt.pendingCommand,
        original.intent,
        prompt.pendingKind,
        option.label,
        snapshot.products
      )
      if (rewritten === null) {
        const { message: reply } = commitDraft({ text: REPLY_LABELS.choiceFailed }, prompt.pendingCommand)
        set((state) => ({ messages: capMessages([...state.messages, reply]) }))
        return
      }
      respond(rewritten, parseCommand(rewritten, snapshot), snapshot)
    },

    approveProposal: (proposalId) => {
      const proposal = get().proposals.find((p) => p.id === proposalId)
      if (!proposal || proposal.status !== "PENDING") return

      const outcome = executeProposal(proposal)
      const { message } = commitDraft(
        outcome.ok
          ? outcome.draft
          : { text: APPROVAL_LABELS.approvalFailed(outcome.reason) },
        ""
      )
      set((state) => ({
        proposals: state.proposals.map((p) =>
          p.id === proposalId
            ? outcome.ok
              ? { ...p, status: "APPROVED" }
              : { ...p, status: "REJECTED", failureReason: outcome.reason }
            : p
        ),
        messages: capMessages([...state.messages, message]),
      }))
    },

    rejectProposal: (proposalId) => {
      const proposal = get().proposals.find((p) => p.id === proposalId)
      if (!proposal || proposal.status !== "PENDING") return
      const { message } = commitDraft({ text: APPROVAL_LABELS.rejected }, "")
      set((state) => ({
        proposals: state.proposals.map((p) =>
          p.id === proposalId ? { ...p, status: "REJECTED" } : p
        ),
        messages: capMessages([...state.messages, message]),
      }))
    },

    clearChat: () => set({ messages: [], proposals: [] }),

    burnAndClearChat: () => {
      const { isBurning, messages } = get()
      if (isBurning || messages.length === 0) return
      set({ isBurning: true })
      setTimeout(() => {
        get().clearChat()
        set({ isBurning: false })
      }, BURN_DURATION_MS)
    },
    }
    },
    {
      name: CHAT_STORAGE_NAME,
      // Rehydrated on the client (chat-view / drawer) so SSR and first client render match.
      skipHydration: true,
      partialize: (state): PersistedChat => ({
        messages: state.messages,
        proposals: state.proposals,
      }),
      merge: (persisted, current) => ({ ...current, ...readPersistedChat(persisted) }),
      onRehydrateStorage: () => () => {
        useChatStore.setState({ hasHydrated: true })
      },
    }
  )
)

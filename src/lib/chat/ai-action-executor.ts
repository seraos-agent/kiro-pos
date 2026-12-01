import {
  AI_LABELS,
  ENGINE_ERROR_FORMATTERS,
  ENGINE_ERROR_MESSAGES,
  PROPOSAL_LABELS,
  REPLY_LABELS,
  THEME_NAMES,
} from "@/lib/chat/chat-labels.utils"
import { getAppConfig } from "@/lib/app-registry"
import { describeEngineError } from "@/lib/chat/engine-error-reply.utils"
import { isRecord } from "@/lib/chat/ai-response.utils"
import {
  buildHoldConfirmedCard,
  buildItemRemovedCard,
  buildItemsAddedCard,
  buildProductAddedCard,
  buildProductRestockedCard,
  buildQuantitySetCard,
  buildThemeSwitchedCard,
  type AddedLine,
} from "@/lib/chat/result-card.builders"
import { PRESET_LABELS } from "@/lib/checkout-labels.utils"
import { roundHalfUp } from "@/lib/money.utils"
import { useCartStore } from "@/store/cart-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useHeldBillsStore } from "@/store/held-bills-store"
import { useUiStore } from "@/store/ui-store"
import type { AiAction } from "@/types/ai-chat.types"
import type { ProposalParams, ReplyDraft } from "@/types/chat.types"
import type { EngineSnapshot, Intent } from "@/types/intent.types"
import type { CartItem, OrderConfig, Product } from "@/types/pos.types"
import type { PaymentMethod } from "@/types/transaction.types"

/**
 * Validates an action from /api/chat and runs it against the stores.
 *
 * Safety (see .kiro/steering/chat-safety.md):
 * - `propose_*` actions only build a PENDING proposal draft. Nothing sensitive runs here.
 *   They execute later, and only, from `approveProposal` in chat-store.
 * - Product and variant IDs must exist in the live catalog. Unknown IDs are rejected.
 * - A failed validation returns a plain reply and changes nothing.
 */

export type AiExecution =
  /** The reply to show. Proposals are drafts, never executed. */
  | { kind: "draft"; draft: ReplyDraft }
  /** A validated intent for chat-store to run through its existing direct-action path. */
  | { kind: "intent"; intent: Intent }

const MAX_ITEMS_PER_ACTION = 20
const MAX_QUANTITY = 999
const MAX_STOCK = 100_000
const MAX_PRICE = 100_000
const MAX_NAME_LENGTH = 60
const MAX_NOTE_LENGTH = 100
const MAX_VARIANTS = 6
const MIN_TABLE = 1
const MAX_TABLE = 12
const PAYMENT_METHODS: readonly PaymentMethod[] = ["Cash", "Card", "QR Pay"]

// ── Small validators ─────────────────────────────────────────────────────────

function plain(text: string): AiExecution {
  return { kind: "draft", draft: { text } }
}

function readString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null
}

function readInt(value: unknown, min: number, max: number): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
    ? value
    : null
}

function readMoney(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= MAX_PRICE
    ? roundHalfUp(value)
    : null
}

function readTable(value: unknown): number | undefined {
  return readInt(value, MIN_TABLE, MAX_TABLE) ?? undefined
}

function replyOr(aiReply: string, fallback: string): string {
  return aiReply.trim().length > 0 ? aiReply.trim() : fallback
}

function lineName(product: Product, variantName?: string): string {
  return variantName ? `${product.name} (${variantName})` : product.name
}

function liveProduct(productId: string): Product | undefined {
  return useCatalogStore.getState().allProducts.find((p) => p.id === productId)
}

/** Finds a cart line by product ID, and by variant ID when one is given. */
function findCartLine(productId: string, variantId: string | undefined): CartItem | undefined {
  const items = useCartStore.getState().items
  return items.find(
    (i) => i.productId === productId && (variantId === undefined || i.variantId === variantId)
  )
}

// ── Direct actions ───────────────────────────────────────────────────────────

interface PlannedAdd {
  product: Product
  variantId?: string
  variantName?: string
  quantity: number
  note?: string
}

function runAddItems(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  const rawItems = payload.items
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > MAX_ITEMS_PER_ACTION) {
    return plain(AI_LABELS.invalidAction)
  }

  // Plan every line first so a bad line never leaves a half-applied command.
  const remaining = new Map<string, number>()
  const plan: PlannedAdd[] = []
  const notes: string[] = []
  for (const raw of rawItems) {
    if (!isRecord(raw)) return plain(AI_LABELS.invalidAction)
    const productId = readString(raw.productId, 100)
    const requested = readInt(raw.quantity, 1, MAX_QUANTITY)
    if (!productId) return plain(AI_LABELS.invalidAction)
    if (requested === null) return plain(AI_LABELS.invalidQuantity)

    const product = snapshot.products.find((p) => p.id === productId)
    if (!product) return plain(AI_LABELS.unknownProduct)

    let variantId: string | undefined
    let variantName: string | undefined
    if (product.variants && product.variants.length > 0) {
      const wanted = readString(raw.variantId, 100)
      if (!wanted) return plain(AI_LABELS.needsVariant(product.name))
      const variant = product.variants.find((v) => v.id === wanted)
      if (!variant) return plain(AI_LABELS.unknownVariant(product.name))
      variantId = variant.id
      variantName = variant.name
    }

    const available = remaining.get(product.id) ?? liveProduct(product.id)?.stock ?? 0
    if (available <= 0) return plain(ENGINE_ERROR_FORMATTERS.outOfStock(product.name))
    const quantity = Math.min(requested, available)
    if (quantity < requested) {
      notes.push(describeEngineError({ code: "insufficient-stock", productName: product.name, available }))
    }
    remaining.set(product.id, available - quantity)
    plan.push({
      product,
      variantId,
      variantName,
      quantity,
      note: readString(raw.note, MAX_NOTE_LENGTH) ?? undefined,
    })
  }

  const tableNumber = getAppConfig(snapshot.preset).features.tables ? readTable(payload.tableNumber) : undefined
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
    const withNote = step.note !== undefined && getAppConfig(snapshot.preset).features.kitchenTicket
    if (withNote && step.note) {
      useCartStore.getState().setNote(step.product.id, step.variantId, step.note)
    }
    added.push({
      name: lineName(step.product, step.variantName),
      quantity: step.quantity,
      ...(withNote && step.note ? { note: step.note } : {}),
    })
  }

  const grandTotal = useCartStore.getState().getTotals(snapshot.preset).grandTotal
  return {
    kind: "draft",
    draft: {
      text: [replyOr(aiReply, REPLY_LABELS.added), ...notes].join("\n"),
      resultCard: buildItemsAddedCard(added, grandTotal),
    },
  }
}

function runRemoveItem(payload: Record<string, unknown>, aiReply: string): AiExecution {
  const productId = readString(payload.productId, 100)
  if (!productId) return plain(AI_LABELS.invalidAction)
  const item = findCartLine(productId, readString(payload.variantId, 100) ?? undefined)
  if (!item) return plain(ENGINE_ERROR_FORMATTERS.notInCart(liveProduct(productId)?.name ?? productId))
  useCartStore.getState().removeItem(item.productId, item.variantId)
  return {
    kind: "draft",
    draft: {
      text: replyOr(aiReply, REPLY_LABELS.removed),
      resultCard: buildItemRemovedCard(item.name, item.quantity),
    },
  }
}

function runSetQuantity(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  const productId = readString(payload.productId, 100)
  const quantity = readInt(payload.quantity, 1, MAX_QUANTITY)
  if (!productId) return plain(AI_LABELS.invalidAction)
  if (quantity === null) return plain(AI_LABELS.invalidQuantity)
  const item = findCartLine(productId, readString(payload.variantId, 100) ?? undefined)
  if (!item) return plain(ENGINE_ERROR_FORMATTERS.notInCart(liveProduct(productId)?.name ?? productId))

  const notes: string[] = []
  let target = quantity
  if (quantity > item.quantity) {
    const product = liveProduct(item.productId)
    const available = product ? product.stock : 0
    const wanted = quantity - item.quantity
    if (wanted > available) {
      target = item.quantity + available
      notes.push(
        describeEngineError({
          code: "insufficient-stock",
          productName: product?.name ?? item.name,
          available,
        })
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
    kind: "draft",
    draft: {
      text: [replyOr(aiReply, REPLY_LABELS.quantityUpdated), ...notes].join("\n"),
      resultCard: buildQuantitySetCard(item.name, target, grandTotal),
    },
  }
}

function runHoldBill(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  if (!getAppConfig(snapshot.preset).features.tables) return plain(REPLY_LABELS.holdFnbOnly)
  const cart = useCartStore.getState()
  if (cart.items.length === 0) return plain(ENGINE_ERROR_MESSAGES["empty-cart-hold"])

  const tableNumber = readTable(payload.tableNumber)
  const config: OrderConfig = { ...cart.orderConfig }
  if (tableNumber !== undefined) {
    config.type = "dine-in"
    config.tableNumber = tableNumber
  }
  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0)
  useHeldBillsStore.getState().addHeldBill(cart.items, config, snapshot.preset)
  // Held items stay deducted from stock, so clear without restoring.
  useCartStore.getState().clearAfterCheckout()
  const label =
    config.tableNumber !== undefined ? REPLY_LABELS.tableLabel(config.tableNumber) : PRESET_LABELS.fnb
  return {
    kind: "draft",
    draft: {
      text: replyOr(aiReply, REPLY_LABELS.billHeld),
      resultCard: buildHoldConfirmedCard(label, itemCount),
    },
  }
}

function runAddProduct(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  const name = readString(payload.name, MAX_NAME_LENGTH)
  const category = readString(payload.category, MAX_NAME_LENGTH)
  const price = readMoney(payload.price)
  const stock = readInt(payload.stock, 0, MAX_STOCK)
  if (!name || !category || price === null || stock === null) {
    return plain(AI_LABELS.invalidProduct)
  }

  const variants: Array<{ name: string; price: number }> = []
  if (payload.variants !== undefined && payload.variants !== null) {
    if (!Array.isArray(payload.variants) || payload.variants.length > MAX_VARIANTS) {
      return plain(AI_LABELS.invalidProduct)
    }
    for (const raw of payload.variants) {
      if (!isRecord(raw)) return plain(AI_LABELS.invalidProduct)
      const variantName = readString(raw.name, MAX_NAME_LENGTH)
      const variantPrice = readMoney(raw.price)
      if (!variantName || variantPrice === null) return plain(AI_LABELS.invalidProduct)
      variants.push({ name: variantName, price: variantPrice })
    }
  }

  const lower = name.toLowerCase()
  if (snapshot.products.some((p) => p.name.toLowerCase() === lower)) {
    return plain(AI_LABELS.duplicateProduct(name))
  }
  // Reuse an existing category spelling so filters do not split in two.
  const knownCategory =
    snapshot.products.find((p) => p.category.toLowerCase() === category.toLowerCase())?.category ??
    category

  const product = useCatalogStore.getState().addProduct({
    name,
    category: knownCategory,
    preset: snapshot.preset,
    basePrice: price,
    stock,
    variants,
  })
  return {
    kind: "draft",
    draft: {
      text: replyOr(aiReply, AI_LABELS.productAdded),
      resultCard: buildProductAddedCard(product.name, product.basePrice, product.stock),
    },
  }
}

function runRestockProduct(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  const productId = readString(payload.productId, 100)
  const quantity = readInt(payload.quantity, 1, MAX_STOCK)
  if (!productId) return plain(AI_LABELS.invalidAction)
  if (quantity === null) return plain(AI_LABELS.invalidQuantity)
  if (!snapshot.products.some((p) => p.id === productId)) return plain(AI_LABELS.unknownProduct)

  if (!useCatalogStore.getState().restockProduct(productId, quantity)) {
    return plain(AI_LABELS.invalidAction)
  }
  const updated = liveProduct(productId)
  if (!updated) return plain(AI_LABELS.invalidAction)
  return {
    kind: "draft",
    draft: {
      text: replyOr(aiReply, AI_LABELS.productRestocked),
      resultCard: buildProductRestockedCard(updated.name, updated.stock),
    },
  }
}

function runSwitchTheme(payload: Record<string, unknown>, aiReply: string): AiExecution {
  const theme = payload.theme
  if (theme !== "light" && theme !== "dark") return plain(AI_LABELS.invalidAction)
  useUiStore.getState().setTheme(theme)
  const label = THEME_NAMES[theme]
  return {
    kind: "draft",
    draft: {
      text: replyOr(aiReply, REPLY_LABELS.themeSwitched(label)),
      resultCard: buildThemeSwitchedCard(label),
    },
  }
}

/** A preset switch resets the cart, so chat-store runs it through its existing direct-action path. */
function delegatePresetSwitch(payload: Record<string, unknown>): AiExecution {
  const preset = payload.preset
  if (preset !== "fnb" && preset !== "retail") return plain(AI_LABELS.invalidAction)
  return { kind: "intent", intent: { type: "switch-preset", preset } }
}

// ── Sensitive actions: proposals only ────────────────────────────────────────

function proposal(
  aiReply: string,
  kind: NonNullable<ReplyDraft["proposal"]>["kind"],
  title: string,
  params: ProposalParams
): AiExecution {
  return {
    kind: "draft",
    draft: { text: replyOr(aiReply, PROPOSAL_LABELS.needsApproval), proposal: { kind, title, params } },
  }
}

function proposeDiscount(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  const type = payload.type
  const value = payload.value
  if (type !== "percent" && type !== "fixed") return plain(AI_LABELS.invalidDiscount)
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return plain(AI_LABELS.invalidDiscount)
  }
  if (type === "percent" && value > 100) return plain(AI_LABELS.invalidDiscount)
  if (snapshot.cartItems.length === 0) return plain(AI_LABELS.discountEmptyCart)
  return proposal(aiReply, "order-discount", PROPOSAL_LABELS.titleOrderDiscount, {
    discount: { type, value: roundHalfUp(value) },
  })
}

function proposeCheckout(
  payload: Record<string, unknown>,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  const method = PAYMENT_METHODS.find((m) => m === payload.method)
  if (!method) return plain(AI_LABELS.invalidPayment)
  if (snapshot.cartItems.length === 0) return plain(ENGINE_ERROR_MESSAGES["cart-empty-checkout"])

  const params: ProposalParams = { method, grandTotal: snapshot.grandTotal }
  if (method === "Cash") {
    const tendered = payload.tendered
    if (typeof tendered !== "number" || !Number.isFinite(tendered) || tendered <= 0) {
      return plain(ENGINE_ERROR_MESSAGES["cash-amount-missing"])
    }
    const rounded = roundHalfUp(tendered)
    if (rounded < snapshot.grandTotal) {
      return plain(ENGINE_ERROR_FORMATTERS.cashShortfall(roundHalfUp(snapshot.grandTotal - rounded)))
    }
    params.tendered = rounded
    params.changeDue = roundHalfUp(rounded - snapshot.grandTotal)
  }
  return proposal(aiReply, "checkout", PROPOSAL_LABELS.titleCheckout, params)
}

function proposeClearCart(aiReply: string, snapshot: EngineSnapshot): AiExecution {
  if (snapshot.cartItems.length === 0) return plain(ENGINE_ERROR_MESSAGES["empty-cart"])
  return proposal(aiReply, "clear-cart", PROPOSAL_LABELS.titleClearCart, {})
}

function proposeVoidLast(aiReply: string, snapshot: EngineSnapshot): AiExecution {
  if (!snapshot.hasPaidTransaction || !snapshot.lastTransaction) {
    return plain(ENGINE_ERROR_MESSAGES["no-transactions"])
  }
  return proposal(aiReply, "void-transaction", PROPOSAL_LABELS.titleVoidTransaction, {
    transactionId: snapshot.lastTransaction.id,
  })
}

// ── Entry point ──────────────────────────────────────────────────────────────

/** Never throws: any failure becomes a plain "nothing was changed" reply. */
export function executeAiAction(
  action: AiAction | null,
  aiReply: string,
  snapshot: EngineSnapshot
): AiExecution {
  if (action === null) return plain(replyOr(aiReply, REPLY_LABELS.genericError))
  try {
    const { payload } = action
    switch (action.type) {
      case "add_items":
        return runAddItems(payload, aiReply, snapshot)
      case "remove_item":
        return runRemoveItem(payload, aiReply)
      case "set_quantity":
        return runSetQuantity(payload, aiReply, snapshot)
      case "hold_bill":
        return runHoldBill(payload, aiReply, snapshot)
      case "add_product":
        return runAddProduct(payload, aiReply, snapshot)
      case "restock_product":
        return runRestockProduct(payload, aiReply, snapshot)
      case "switch_preset":
        return delegatePresetSwitch(payload)
      case "switch_theme":
        return runSwitchTheme(payload, aiReply)
      case "propose_discount":
        return proposeDiscount(payload, aiReply, snapshot)
      case "propose_checkout":
        return proposeCheckout(payload, aiReply, snapshot)
      case "propose_clear_cart":
        return proposeClearCart(aiReply, snapshot)
      case "propose_void_last":
        return proposeVoidLast(aiReply, snapshot)
    }
  } catch {
    return plain(AI_LABELS.invalidAction)
  }
}

import { getAppConfig } from "@/lib/app-registry"
import { matchConfidence, rankProducts } from "@/lib/chat/fuzzy-match.utils"
import { roundHalfUp } from "@/lib/money.utils"
import type { ChoiceOption } from "@/types/chat.types"
import type {
  AddClause,
  EngineError,
  EngineSnapshot,
  Intent,
  ParseResult,
  Preset,
  ThemeName,
} from "@/types/intent.types"
import type { DiscountSpec, Product } from "@/types/pos.types"
import type { PaymentMethod } from "@/types/transaction.types"

export const MIN_TABLE = 1
export const MAX_TABLE = 12
export const AUTO_SELECT_CONFIDENCE = 0.8
export const AUTO_SELECT_GAP = 0.1
export const MIN_MATCH_CONFIDENCE = 0.5
export const MAX_CHOICES = 5

const NUMBER = String.raw`\d+(?:\.\d+)?`

// ── Generic helpers ──────────────────────────────────────────────────────────

/** Trim, collapse whitespace, drop trailing sentence punctuation. */
export function cleanInput(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[?!.\s]+$/, "")
}

/** Lowercase and strip diacritics (for keyword matching only). */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function ok(intent: Intent): ParseResult {
  return { intent }
}

function fail(intent: Intent, error: EngineError): ParseResult {
  return { intent, error }
}

// ── Add-clause helpers ───────────────────────────────────────────────────────

/** Splits "A and B, C" into clauses. */
export function splitAddClauses(text: string): string[] {
  return text
    .split(/\s*,\s*|\s+and\s+|\s*&\s*/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
}

/**
 * Reads a leading quantity token. Missing token defaults to 1.
 * A numeric token that is not a positive integer yields `valid: false`.
 */
export function extractQuantity(clause: string): {
  quantity: number
  valid: boolean
  rest: string
} {
  const match = clause.match(new RegExp(`^(-?${NUMBER})(?:\\s*x)?\\s+(.+)$`, "i"))
  if (!match) return { quantity: 1, valid: true, rest: clause }
  const value = Number(match[1])
  const valid = Number.isInteger(value) && value > 0
  return { quantity: valid ? value : 0, valid, rest: match[2].trim() }
}

/** Reads a trailing "to/for/at Table N" and removes it from the text. */
export function extractTableNumber(text: string): {
  rest: string
  tableNumber?: number
} {
  const match = text.match(/\s*(?:\b(?:to|for|at|on)\s+)?\btable\s+(\d+)\s*$/i)
  if (!match || match.index === undefined) return { rest: text }
  return { rest: text.slice(0, match.index).trim(), tableNumber: Number(match[1]) }
}

/** Reads a trailing kitchen note ("less ice", "no sugar", ...). */
export function extractNote(clause: string): { rest: string; note?: string } {
  const match = clause.match(
    /\s+((?:less|extra|no|without|more|with|light)\b.*)$/i
  )
  if (!match || match.index === undefined) return { rest: clause }
  return { rest: clause.slice(0, match.index).trim(), note: match[1].trim() }
}

function collectVariantNames(products: Product[]): Set<string> {
  const names = new Set<string>()
  for (const product of products) {
    for (const variant of product.variants ?? []) {
      names.add(fold(variant.name))
    }
  }
  return names
}

/** Pulls a variant word (last or first token) out of the product phrase. */
export function extractVariantPhrase(
  clause: string,
  variantNames: Set<string>
): { rest: string; variantPhrase?: string } {
  const tokens = clause.split(" ").filter((t) => t.length > 0)
  if (tokens.length < 2) return { rest: clause }
  const last = tokens[tokens.length - 1]
  if (variantNames.has(fold(last))) {
    return { rest: tokens.slice(0, -1).join(" "), variantPhrase: last }
  }
  const first = tokens[0]
  if (variantNames.has(fold(first))) {
    return { rest: tokens.slice(1).join(" "), variantPhrase: first }
  }
  return { rest: clause }
}

// ── Product resolution ───────────────────────────────────────────────────────

type Resolution =
  | { ok: true; product: Product }
  | { ok: false; error: EngineError }

/** Applies the auto-select / choice / not-found rules. */
export function matchProduct(phrase: string, products: Product[]): Resolution {
  const ranked = rankProducts(phrase, products)
  const top = ranked[0]
  if (!top || top.confidence < MIN_MATCH_CONFIDENCE) {
    return { ok: false, error: { code: "product-not-found" } }
  }
  const second = ranked[1]
  const clearWinner =
    top.confidence >= AUTO_SELECT_CONFIDENCE &&
    (!second || top.confidence - second.confidence > AUTO_SELECT_GAP)
  if (clearWinner) {
    const product = products.find((p) => p.id === top.id)
    if (product) return { ok: true, product }
  }
  const options: ChoiceOption[] = ranked
    .filter((o) => o.confidence >= MIN_MATCH_CONFIDENCE)
    .slice(0, MAX_CHOICES)
  return { ok: false, error: { code: "ambiguous-product", options } }
}

function resolveVariant(
  product: Product,
  variantPhrase: string | undefined
): EngineError | null {
  const variants = product.variants
  if (!variants || variants.length === 0) return null
  const variantOptions = (): ChoiceOption[] =>
    variants.slice(0, MAX_CHOICES).map((v) => ({
      id: v.id,
      label: v.name,
      confidence: 1,
    }))
  if (!variantPhrase) return { code: "needs-variant", options: variantOptions() }
  const found = variants.some(
    (v) => matchConfidence(variantPhrase, v.name) >= AUTO_SELECT_CONFIDENCE
  )
  return found ? null : { code: "needs-variant", options: variantOptions() }
}

function validateClause(clause: AddClause, products: Product[]): EngineError | null {
  const resolved = matchProduct(clause.productPhrase, products)
  if (!resolved.ok) return resolved.error
  const { product } = resolved
  const variantError = resolveVariant(product, clause.variantPhrase)
  if (variantError) return variantError
  if (product.stock <= 0) {
    return { code: "out-of-stock", productName: product.name }
  }
  if (clause.quantity > product.stock) {
    return {
      code: "insufficient-stock",
      productName: product.name,
      available: product.stock,
    }
  }
  return null
}

// ── Discount / checkout helpers ──────────────────────────────────────────────

/** Reads "15%" or "$5" / "5 dollars" from a discount command. */
export function extractDiscount(text: string): DiscountSpec | null {
  const percent = text.match(new RegExp(`(${NUMBER})\\s*(?:%|percent\\b)`, "i"))
  if (percent) return { type: "percent", value: Number(percent[1]) }
  const dollars =
    text.match(new RegExp(`\\$\\s*(${NUMBER})`)) ??
    text.match(new RegExp(`(${NUMBER})\\s*(?:dollars?|usd|bucks)\\b`, "i"))
  if (dollars) return { type: "fixed", value: Number(dollars[1]) }
  return null
}

/** Reads payment method and cash tendered amount. */
export function extractCheckout(text: string): {
  method: PaymentMethod
  tendered?: number
} {
  const lower = fold(text)
  let method: PaymentMethod = "Cash"
  if (/\bqr\b|\bqris\b|\bqrpay\b/.test(lower)) method = "QR Pay"
  else if (/\bcard\b|\bdebit\b|\bcredit\b/.test(lower)) method = "Card"

  const amount =
    text.match(new RegExp(`\\$\\s*(${NUMBER})`)) ??
    text.match(new RegExp(`(${NUMBER})\\s*(?:dollars?|usd|bucks)\\b`, "i")) ??
    text.match(new RegExp(`\\bcash\\s+(${NUMBER})`, "i"))
  return amount ? { method, tendered: Number(amount[1]) } : { method }
}

// ── Intent parsing ───────────────────────────────────────────────────────────

function parseAdd(body: string, snapshot: EngineSnapshot, raw: string): ParseResult {
  const withoutTarget = body.replace(/\s+to\s+(?:the\s+|my\s+)?(?:cart|order|bill)\s*$/i, "")
  const { rest, tableNumber } = extractTableNumber(withoutTarget)
  const variantNames = collectVariantNames(snapshot.products)
  const { features } = getAppConfig(snapshot.preset)

  const clauses: AddClause[] = []
  let quantityInvalid = false
  for (const part of splitAddClauses(rest)) {
    const q = extractQuantity(part)
    if (!q.valid) quantityInvalid = true
    const noted = extractNote(q.rest)
    const varianted = extractVariantPhrase(noted.rest, variantNames)
    if (varianted.rest.length === 0) continue
    const clause: AddClause = {
      productPhrase: varianted.rest,
      quantity: q.quantity,
    }
    if (varianted.variantPhrase) clause.variantPhrase = varianted.variantPhrase
    if (features.kitchenTicket && noted.note) clause.note = noted.note
    if (tableNumber !== undefined) clause.tableNumber = tableNumber
    clauses.push(clause)
  }

  if (clauses.length === 0) return fail({ type: "unrecognized", raw }, { code: "unrecognized" })
  const intent: Intent = { type: "add-items", clauses }

  if (quantityInvalid) return fail(intent, { code: "invalid-quantity" })
  if (tableNumber !== undefined) {
    if (!features.tables) return fail(intent, { code: "table-not-allowed-retail" })
    if (tableNumber < MIN_TABLE || tableNumber > MAX_TABLE) {
      return fail(intent, { code: "invalid-table", validRange: [MIN_TABLE, MAX_TABLE] })
    }
  }
  for (const clause of clauses) {
    const error = validateClause(clause, snapshot.products)
    if (error) return fail(intent, error)
  }
  return ok(intent)
}

function bestCartMatch(phrase: string, snapshot: EngineSnapshot): number {
  return snapshot.cartItems.reduce(
    (best, item) => Math.max(best, matchConfidence(phrase, item.name)),
    0
  )
}

function parseThemeOrPreset(text: string): Intent | null {
  const lower = fold(text)
  const themeMatch = lower.match(/^(?:enable|switch to|use|activate|set|turn on|change to)?\s*(?:the\s+)?(.+?)\s+(?:theme|mode)$/)
  if (themeMatch) {
    const name = themeMatch[1]
    let theme: ThemeName | null = null
    if (/kiroween|halloween/.test(name)) theme = "dark"
    else if (/light/.test(name)) theme = "light"
    else if (/dark|oled/.test(name)) theme = "dark"
    if (theme) return { type: "switch-theme", theme }
  }
  const presetMatch = lower.match(/^(?:switch|change|go)\s+(?:to\s+)?(?:the\s+)?(.+)$/)
  if (presetMatch) {
    const name = presetMatch[1]
    let preset: Preset | null = null
    if (/\bretail\b|\bstore\b|\bshop\b/.test(name)) preset = "retail"
    else if (/\bcafe\b|\bfnb\b|f&b|\brestaurant\b|\bf and b\b/.test(name)) preset = "fnb"
    if (preset) return { type: "switch-preset", preset }
  }
  return null
}

export function parseCommand(raw: string, snapshot: EngineSnapshot): ParseResult {
  const text = cleanInput(raw)
  const unrecognized: ParseResult = fail(
    { type: "unrecognized", raw },
    { code: "unrecognized" }
  )
  if (text.length === 0) return unrecognized
  const lower = fold(text)

  // Theme / preset switch
  const switched = parseThemeOrPreset(text)
  if (switched) return ok(switched)

  // Sensitive: void, clear
  if (/^void\b/.test(lower)) {
    const intent: Intent = { type: "void-transaction" }
    return snapshot.hasPaidTransaction ? ok(intent) : fail(intent, { code: "no-transactions" })
  }
  if (/^(?:clear|empty|reset)\s+(?:the\s+|my\s+)?(?:cart|basket|order)$/.test(lower)) {
    const intent: Intent = { type: "clear-cart" }
    return snapshot.cartItems.length > 0 ? ok(intent) : fail(intent, { code: "empty-cart" })
  }

  // Sensitive: order discount (any % or $)
  if (/\bdiscount\b/.test(lower)) {
    const discount = extractDiscount(text)
    if (discount) return ok({ type: "order-discount", discount })
    return unrecognized
  }

  // Sensitive: checkout
  if (/^(?:checkout|check out|pay|charge)\b/.test(lower)) {
    const { method, tendered } = extractCheckout(text)
    const intent: Intent =
      tendered === undefined ? { type: "checkout", method } : { type: "checkout", method, tendered }
    if (snapshot.cartItems.length === 0) return fail(intent, { code: "cart-empty-checkout" })
    if (method === "Cash") {
      if (tendered === undefined) return fail(intent, { code: "cash-amount-missing" })
      if (tendered < snapshot.grandTotal) {
        return fail(intent, {
          code: "cash-shortfall",
          shortfall: roundHalfUp(snapshot.grandTotal - tendered),
        })
      }
    }
    return ok(intent)
  }

  // Reads
  if (/(?:sales (?:summary|today|report)|today'?s sales|summary of (?:today'?s )?sales)/.test(lower)) {
    return ok({ type: "sales-summary" })
  }
  if (/^(?:what'?s|what is|show|view|see|list)\s+(?:in\s+|inside\s+)?(?:the\s+|my\s+)?(?:cart|basket)$|^cart contents$/.test(lower)) {
    return ok({ type: "cart-contents" })
  }

  const stockPhrase =
    text.match(/^(?:check\s+)?stock\s+(?:for|of|on)\s+(.+)$/i)?.[1] ??
    text.match(/^check\s+(.+?)\s+stock$/i)?.[1] ??
    text.match(/^how many\s+(.+?)\s+(?:are\s+)?(?:left|in stock)$/i)?.[1] ??
    text.match(/^(?:is|are)\s+(.+?)\s+in stock$/i)?.[1]
  if (stockPhrase) {
    const intent: Intent = { type: "stock-check", productPhrase: stockPhrase.trim() }
    const resolved = matchProduct(stockPhrase, snapshot.products)
    return resolved.ok ? ok(intent) : fail(intent, resolved.error)
  }

  // Cart edits
  const hold = text.match(/^(?:hold|park|save)\s+(?:this\s+|the\s+|my\s+)?(?:bill|order|cart)(?:\s+(?:as|for|on)\s+(.+))?$/i)
  if (hold) {
    const intent: Intent = { type: "hold-bill", tableLabel: (hold[1] ?? "").trim() }
    return snapshot.cartItems.length > 0 ? ok(intent) : fail(intent, { code: "empty-cart-hold" })
  }

  const set = text.match(new RegExp(`^(?:set|change|update)\\s+(.+?)\\s+(?:to|=)\\s+(-?${NUMBER})$`, "i"))
  if (set) {
    const value = Number(set[2])
    const intent: Intent = {
      type: "set-quantity",
      productPhrase: set[1].trim(),
      quantity: Number.isInteger(value) && value > 0 ? value : 0,
    }
    if (intent.quantity === 0) return fail(intent, { code: "invalid-quantity" })
    return bestCartMatch(intent.productPhrase, snapshot) >= MIN_MATCH_CONFIDENCE
      ? ok(intent)
      : fail(intent, { code: "not-in-cart", productPhrase: intent.productPhrase })
  }

  const remove = text.match(/^(?:remove|delete|take off|drop)\s+(.+?)(?:\s+from\s+(?:the\s+|my\s+)?(?:cart|order|bill))?$/i)
  if (remove) {
    const intent: Intent = { type: "remove-item", productPhrase: remove[1].trim() }
    return bestCartMatch(intent.productPhrase, snapshot) >= MIN_MATCH_CONFIDENCE
      ? ok(intent)
      : fail(intent, { code: "not-in-cart", productPhrase: intent.productPhrase })
  }

  const add = text.match(/^(?:add|put|order|i want|i'd like|give me)\s+(.+)$/i)
  if (add) return parseAdd(add[1], snapshot, raw)

  const search = text.match(/^(?:find|search(?:\s+for)?|look up|do you have|show me)\s+(.+)$/i)
  if (search) return ok({ type: "product-search", query: search[1].trim() })

  return unrecognized
}

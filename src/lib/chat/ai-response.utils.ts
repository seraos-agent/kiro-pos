import {
  AI_ACTION_TYPES,
  AI_HISTORY_LIMIT,
  AI_MESSAGE_MAX_CHARS,
  type AiAction,
  type AiActionType,
  type AiChatContext,
  type AiChatRequest,
  type AiChatResponse,
  type AiContextProduct,
  type AiContextVariant,
  type AiHistoryMessage,
} from "@/types/ai-chat.types"

/** Pure validators for data crossing the /api/chat boundary. No store access. */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isActionType(value: unknown): value is AiActionType {
  return typeof value === "string" && (AI_ACTION_TYPES as readonly string[]).includes(value)
}

function parseAction(value: unknown): AiAction | null | undefined {
  if (value === null || value === undefined) return null
  if (!isRecord(value) || !isActionType(value.type)) return undefined
  const payload = value.payload === undefined ? {} : value.payload
  if (!isRecord(payload)) return undefined
  return { type: value.type, payload }
}

/** Removes a ```json fence if the model added one. */
function stripFence(text: string): string {
  const trimmed = text.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return fenced ? fenced[1] : trimmed
}

export const MAX_REPLY_EMOJIS = 2

const EMOJI_PATTERN = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu

/** Keeps the first few emojis and drops the rest, so replies never turn into emoji spam. */
export function limitEmojis(text: string, max: number = MAX_REPLY_EMOJIS): string {
  let seen = 0
  return text
    .replace(EMOJI_PATTERN, (emoji) => (++seen <= max ? emoji : ""))
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,!?~])/g, "$1")
    .trim()
}

/** Reads JSON from the model text, tolerating a fence or text around the object. */
function readJson(raw: string): unknown {
  const cleaned = stripFence(raw)
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf("{")
    const end = cleaned.lastIndexOf("}")
    if (start === -1 || end <= start) return undefined
    try {
      return JSON.parse(cleaned.slice(start, end + 1))
    } catch {
      return undefined
    }
  }
}

/**
 * Models sometimes wrap the object in an array, or answer with content blocks like
 * [{"type":"text","text":"..."}]. Unwrap both. A text block carries a chat reply only (no action).
 */
function unwrap(data: unknown): unknown {
  if (!Array.isArray(data)) return data
  const withReply = data.find((entry) => isRecord(entry) && "reply" in entry)
  if (withReply) return withReply
  const textBlock = data.find(
    (entry) => isRecord(entry) && entry.type === "text" && typeof entry.text === "string"
  )
  return isRecord(textBlock) ? { reply: textBlock.text, action: null } : undefined
}

/** Parses the model's raw text into a validated reply. Returns null when anything is off. */
export function parseModelOutput(raw: string): { reply: string; action: AiAction | null } | null {
  const data = unwrap(readJson(raw))
  if (!isRecord(data) || typeof data.reply !== "string") return null
  const action = parseAction(data.action)
  if (action === undefined) return null
  return { reply: limitEmojis(data.reply).slice(0, AI_MESSAGE_MAX_CHARS), action }
}

/** Validates a /api/chat response on the client. Anything unexpected becomes a fallback. */
export function parseChatResponse(data: unknown): AiChatResponse {
  if (!isRecord(data) || data.fallback !== false || typeof data.reply !== "string") {
    return { fallback: true }
  }
  const action = parseAction(data.action)
  if (action === undefined) return { fallback: true }
  return { fallback: false, reply: data.reply, action }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function parseVariants(value: unknown): AiContextVariant[] | null {
  if (!Array.isArray(value)) return null
  const variants: AiContextVariant[] = []
  for (const v of value) {
    if (!isRecord(v) || typeof v.id !== "string" || typeof v.name !== "string") return null
    if (!isFiniteNumber(v.price)) return null
    variants.push({ id: v.id, name: v.name, price: v.price })
  }
  return variants
}

function parseProducts(value: unknown): AiContextProduct[] | null {
  if (!Array.isArray(value)) return null
  const products: AiContextProduct[] = []
  for (const row of value) {
    if (!Array.isArray(row) || row.length !== 6) return null
    const [id, name, category, price, stock, rawVariants] = row as unknown[]
    const variants = parseVariants(rawVariants)
    if (
      typeof id !== "string" ||
      typeof name !== "string" ||
      typeof category !== "string" ||
      !isFiniteNumber(price) ||
      !isFiniteNumber(stock) ||
      variants === null
    ) {
      return null
    }
    products.push([id, name, category, price, stock, variants])
  }
  return products
}

function parseContext(value: unknown): AiChatContext | null {
  if (!isRecord(value)) return null
  const { preset, products, cart, salesToday, hasPaidTransaction } = value
  if (preset !== "fnb" && preset !== "retail") return null
  const parsedProducts = parseProducts(products)
  if (parsedProducts === null || !isRecord(cart) || !isRecord(salesToday)) return null
  if (!Array.isArray(cart.items) || !isFiniteNumber(cart.grandTotal)) return null
  if (!isFiniteNumber(salesToday.paidCount) || !isFiniteNumber(salesToday.total)) return null

  const items: AiChatContext["cart"]["items"] = []
  for (const item of cart.items) {
    if (
      !isRecord(item) ||
      typeof item.productId !== "string" ||
      typeof item.name !== "string" ||
      !isFiniteNumber(item.quantity) ||
      !isFiniteNumber(item.price) ||
      (item.variantId !== null && typeof item.variantId !== "string")
    ) {
      return null
    }
    items.push({
      productId: item.productId,
      variantId: item.variantId,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
    })
  }
  return {
    preset,
    products: parsedProducts,
    cart: { items, grandTotal: cart.grandTotal },
    salesToday: { paidCount: salesToday.paidCount, total: salesToday.total },
    hasPaidTransaction: hasPaidTransaction === true,
  }
}

function parseHistory(value: unknown): AiHistoryMessage[] {
  if (!Array.isArray(value)) return []
  const history: AiHistoryMessage[] = []
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.content !== "string") continue
    if (entry.role !== "user" && entry.role !== "assistant") continue
    history.push({ role: entry.role, content: entry.content.slice(0, AI_MESSAGE_MAX_CHARS) })
  }
  return history.slice(-AI_HISTORY_LIMIT)
}

/** Validates the POST body of /api/chat. Returns null for a malformed request. */
export function parseChatRequest(body: unknown): AiChatRequest | null {
  if (!isRecord(body) || typeof body.message !== "string") return null
  const message = body.message.trim()
  if (message.length === 0) return null
  const context = parseContext(body.context)
  if (context === null) return null
  return {
    message: message.slice(0, AI_MESSAGE_MAX_CHARS),
    history: parseHistory(body.history),
    context,
  }
}

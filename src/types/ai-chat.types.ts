/** Wire types shared by the /api/chat route handler and the chat client. */

export const AI_ACTION_TYPES = [
  "add_items",
  "remove_item",
  "set_quantity",
  "hold_bill",
  "add_product",
  "restock_product",
  "switch_preset",
  "switch_theme",
  "propose_discount",
  "propose_checkout",
  "propose_clear_cart",
  "propose_void_last",
] as const

export type AiActionType = (typeof AI_ACTION_TYPES)[number]

export interface AiAction {
  type: AiActionType
  payload: Record<string, unknown>
}

export interface AiHistoryMessage {
  role: "user" | "assistant"
  content: string
}

export interface AiContextVariant {
  id: string
  name: string
  price: number
}

/** [id, name, category, price, stock, variants] */
export type AiContextProduct = [string, string, string, number, number, AiContextVariant[]]

export interface AiContextCartLine {
  productId: string
  variantId: string | null
  name: string
  quantity: number
  price: number
}

export interface AiChatContext {
  preset: "fnb" | "retail"
  /** Compact catalog rows: [id, name, category, price, stock, variants]. */
  products: AiContextProduct[]
  cart: { items: AiContextCartLine[]; grandTotal: number }
  salesToday: { paidCount: number; total: number }
  hasPaidTransaction: boolean
}

export interface AiChatRequest {
  message: string
  history: AiHistoryMessage[]
  context: AiChatContext
}

export interface AiChatSuccess {
  fallback: false
  reply: string
  action: AiAction | null
}

export interface AiChatFallback {
  fallback: true
}

export type AiChatResponse = AiChatSuccess | AiChatFallback

export interface AiStatus {
  aiEnabled: boolean
  model: string
}

export const AI_HISTORY_LIMIT = 6
export const AI_MESSAGE_MAX_CHARS = 1000

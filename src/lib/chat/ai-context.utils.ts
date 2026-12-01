import { roundHalfUp } from "@/lib/money.utils"
import {
  AI_HISTORY_LIMIT,
  AI_MESSAGE_MAX_CHARS,
  type AiChatContext,
  type AiHistoryMessage,
} from "@/types/ai-chat.types"
import type { ChatMessage } from "@/types/chat.types"
import type { EngineSnapshot } from "@/types/intent.types"

/** Pure helpers that shape plain data for /api/chat. No store access. */

export function buildAiContext(snapshot: EngineSnapshot): AiChatContext {
  const paidToday = snapshot.transactionsToday.filter((t) => t.status === "PAID")
  return {
    preset: snapshot.preset,
    products: snapshot.products.map((p) => [
      p.id,
      p.name,
      p.category,
      p.basePrice,
      p.stock,
      (p.variants ?? []).map((v) => ({ id: v.id, name: v.name, price: v.price })),
    ]),
    cart: {
      items: snapshot.cartItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId ?? null,
        name: i.name,
        quantity: i.quantity,
        price: i.price,
      })),
      grandTotal: snapshot.grandTotal,
    },
    salesToday: {
      paidCount: paidToday.length,
      total: roundHalfUp(paidToday.reduce((sum, t) => sum + t.totals.grandTotal, 0)),
    },
    hasPaidTransaction: snapshot.hasPaidTransaction,
  }
}

/** Last chat messages (before the new one) in model format, capped at AI_HISTORY_LIMIT. */
export function buildAiHistory(messages: ChatMessage[]): AiHistoryMessage[] {
  return messages
    .filter((m) => m.text.trim().length > 0)
    .slice(-AI_HISTORY_LIMIT)
    .map((m): AiHistoryMessage => ({
      role: m.role === "cashier" ? "user" : "assistant",
      content: m.text.slice(0, AI_MESSAGE_MAX_CHARS),
    }))
}

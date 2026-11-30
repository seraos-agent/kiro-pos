import {
  CHAT_LABELS,
  ENGINE_ERROR_FORMATTERS,
  ENGINE_ERROR_MESSAGES,
} from "@/lib/chat/chat-labels.utils"
import type { EngineError } from "@/types/intent.types"

/** Maps an EngineError to the plain-text assistant reply. Pure. */
export function describeEngineError(error: EngineError): string {
  switch (error.code) {
    case "invalid-table":
      return ENGINE_ERROR_FORMATTERS.invalidTable(error.validRange[0], error.validRange[1])
    case "out-of-stock":
      return ENGINE_ERROR_FORMATTERS.outOfStock(error.productName)
    case "insufficient-stock":
      return ENGINE_ERROR_FORMATTERS.insufficientStock(error.productName, error.available)
    case "not-in-cart":
      return ENGINE_ERROR_FORMATTERS.notInCart(error.productPhrase)
    case "cash-shortfall":
      return ENGINE_ERROR_FORMATTERS.cashShortfall(error.shortfall)
    case "ambiguous-product":
    case "needs-variant":
      return CHAT_LABELS.choicePrompt
    default:
      return ENGINE_ERROR_MESSAGES[error.code] ?? CHAT_LABELS.unrecognized
  }
}

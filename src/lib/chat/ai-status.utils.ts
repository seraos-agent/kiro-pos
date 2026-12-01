import { AI_LABELS } from "@/lib/chat/chat-labels.utils"
import type { AiStatus } from "@/types/ai-chat.types"

const DEFAULT_MODEL_ID = "qwen3.8-flash"
const DEFAULT_MODEL_NAME = "Qwen 3.8 Flash"

/** Text for the status badge: the model name when AI is on, otherwise "Local Engine". */
export function formatAiBadgeLabel(status: AiStatus): string {
  if (!status.aiEnabled) return AI_LABELS.badgeLocal
  return status.model.toLowerCase() === DEFAULT_MODEL_ID ? DEFAULT_MODEL_NAME : status.model
}

import { parseChatResponse } from "@/lib/chat/ai-response.utils"
import type {
  AiChatContext,
  AiChatResponse,
  AiHistoryMessage,
  AiStatus,
} from "@/types/ai-chat.types"

/** Slightly above the server's 12 s model timeout, so the server answers first. */
const CLIENT_TIMEOUT_MS = 15_000

/**
 * Asks /api/chat for a reply. Never throws: any network error, timeout or
 * unexpected payload resolves to `{ fallback: true }`.
 */
export async function requestAiReply(
  message: string,
  history: AiHistoryMessage[],
  context: AiChatContext
): Promise<AiChatResponse> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS)
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history, context }),
      signal: controller.signal,
    })
    if (!response.ok) return { fallback: true }
    return parseChatResponse(await response.json())
  } catch {
    return { fallback: true }
  } finally {
    clearTimeout(timer)
  }
}

/** Reads GET /api/chat. Returns null when the status cannot be determined. */
export async function fetchAiStatus(): Promise<AiStatus | null> {
  try {
    const response = await fetch("/api/chat", { cache: "no-store" })
    if (!response.ok) return null
    const data: unknown = await response.json()
    if (
      typeof data === "object" &&
      data !== null &&
      "aiEnabled" in data &&
      "model" in data &&
      typeof data.aiEnabled === "boolean" &&
      typeof data.model === "string"
    ) {
      return { aiEnabled: data.aiEnabled, model: data.model }
    }
    return null
  } catch {
    return null
  }
}

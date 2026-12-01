import { connection, NextResponse } from "next/server"
import { buildModelMessages } from "@/lib/chat/ai-prompt.utils"
import { isRecord, parseChatRequest, parseModelOutput } from "@/lib/chat/ai-response.utils"
import type { AiChatResponse, AiStatus } from "@/types/ai-chat.types"

const DEFAULT_MODEL = "qwen3.8-flash"
const DEFAULT_BASE_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
const AI_TIMEOUT_MS = 12_000
const MAX_ATTEMPTS = 2

const FALLBACK: AiChatResponse = { fallback: true }

/** Logs why the AI path was skipped (never the key or the request), then tells the client to fall back. */
function fallback(reason: string): NextResponse<AiChatResponse> {
  console.warn(`[api/chat] fallback: ${reason}`)
  return NextResponse.json(FALLBACK)
}

function getModel(): string {
  return process.env.AI_MODEL || DEFAULT_MODEL
}

function getBaseUrl(): string {
  return (process.env.AI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "")
}

/** Never returns the API key, only whether one is configured. */
export async function GET(): Promise<NextResponse<AiStatus>> {
  // Opt out of prerendering so env vars are read per request, not frozen at build time.
  await connection()
  return NextResponse.json({ aiEnabled: Boolean(process.env.AI_API_KEY), model: getModel() })
}

function extractContent(data: unknown): string | null {
  if (!isRecord(data) || !Array.isArray(data.choices)) return null
  const first: unknown = data.choices[0]
  if (!isRecord(first) || !isRecord(first.message)) return null
  const content = first.message.content
  return typeof content === "string" ? content : null
}

export async function POST(request: Request): Promise<NextResponse<AiChatResponse | { error: string }>> {
  const apiKey = process.env.AI_API_KEY
  if (!apiKey) return NextResponse.json(FALLBACK)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 })
  }
  const parsed = parseChatRequest(body)
  if (!parsed) {
    console.warn("[api/chat] rejected: request body failed validation")
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)
  try {
    // The model occasionally answers in the wrong shape. Retry once before giving up.
    let lastIssue = "no attempt"
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const response = await fetch(`${getBaseUrl()}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: getModel(),
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: buildModelMessages(parsed),
        }),
        signal: controller.signal,
        cache: "no-store",
      })
      if (!response.ok) return fallback(`upstream HTTP ${response.status}`)

      const content = extractContent(await response.json())
      if (content === null) return fallback("no message content in upstream response")
      const output = parseModelOutput(content)
      if (output && output.reply.length > 0) {
        return NextResponse.json({ fallback: false, reply: output.reply, action: output.action })
      }
      lastIssue = `unparseable model output (attempt ${attempt}): ${content.slice(0, 300)}`
    }
    return fallback(lastIssue)
  } catch (error) {
    // Timeout, network failure or unreadable body: the client falls back to the local engine.
    return fallback(error instanceof Error ? `${error.name}: ${error.message}` : "unknown error")
  } finally {
    clearTimeout(timer)
  }
}

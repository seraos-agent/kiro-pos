"use client"

import { useEffect, useState } from "react"
import { fetchAiStatus } from "@/lib/chat/ai-chat-client"
import type { AiStatus } from "@/types/ai-chat.types"

const LOCAL_STATUS: AiStatus = { aiEnabled: false, model: "" }

let cachedStatus: AiStatus | null = null

/**
 * Reads GET /api/chat once per page load. Returns null while loading.
 * If the request fails the status is the local engine, which is what chat falls back to.
 */
export function useAiStatus(): AiStatus | null {
  const [status, setStatus] = useState<AiStatus | null>(cachedStatus)

  useEffect(() => {
    if (cachedStatus) return
    let active = true
    void fetchAiStatus().then((result) => {
      cachedStatus = result
      if (active) setStatus(result ?? LOCAL_STATUS)
    })
    return () => {
      active = false
    }
  }, [])

  return status
}

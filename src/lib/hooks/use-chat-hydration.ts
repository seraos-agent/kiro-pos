"use client"

import { useEffect } from "react"
import { useChatStore } from "@/store/chat-store"

/**
 * Rehydrates the persisted chat history on the client (the store uses skipHydration)
 * and returns whether history is ready to render.
 */
export function useChatHydration(): boolean {
  const hasHydrated = useChatStore((state) => state.hasHydrated)

  useEffect(() => {
    if (!useChatStore.getState().hasHydrated) {
      void useChatStore.persist.rehydrate()
    }
  }, [])

  return hasHydrated
}

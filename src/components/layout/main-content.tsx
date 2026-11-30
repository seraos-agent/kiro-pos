"use client"

import { ChatView } from "@/components/chat/chat-view"
import { PosLayout } from "@/components/pos/pos-layout"
import { SettingsView } from "@/components/settings/settings-view"
import { ShiftView } from "@/components/shift/shift-view"
import { useUiStore } from "@/store/ui-store"

export function MainContent() {
  const { activeView } = useUiStore()

  if (activeView === "pos") {
    return (
      <main className="flex-1 overflow-hidden">
        <PosLayout />
      </main>
    )
  }
  if (activeView === "chat") {
    return (
      <main className="flex-1 overflow-hidden">
        <ChatView />
      </main>
    )
  }
  if (activeView === "shift") {
    return (
      <main className="ambient-bg flex-1 overflow-y-auto">
        <ShiftView />
      </main>
    )
  }
  return (
    <main className="ambient-bg flex-1 overflow-y-auto">
      <SettingsView />
    </main>
  )
}

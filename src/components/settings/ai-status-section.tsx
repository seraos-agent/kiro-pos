"use client"

import { Bot } from "lucide-react"
import { AiStatusBadge } from "@/components/chat/ai-status-badge"
import { SettingsPanel } from "@/components/settings/settings-panel"
import { AI_LABELS } from "@/lib/chat/chat-labels.utils"
import { useAiStatus } from "@/lib/hooks/use-ai-status"

export function AiStatusSection() {
  const status = useAiStatus()
  const description = !status
    ? AI_LABELS.settingsUnknown
    : status.aiEnabled
      ? AI_LABELS.settingsActive
      : AI_LABELS.settingsLocal

  return (
    <SettingsPanel
      title={AI_LABELS.settingsTitle}
      description={description}
      icon={Bot}
      action={<AiStatusBadge />}
    />
  )
}

"use client"

import { useEffect, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { CheckCircle2, Database, RotateCcw, X } from "lucide-react"
import { SettingsPanel } from "@/components/settings/settings-panel"
import { Button } from "@/components/ui/button"
import { resetDemoData } from "@/lib/demo-reset.utils"
import { SETTINGS_LABELS } from "@/lib/shift-labels.utils"
import { cn } from "@/lib/utils"

const SUCCESS_MESSAGE_DURATION_MS = 4000

export function DemoDataSection() {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  function handleConfirm() {
    resetDemoData()
    setConfirmOpen(false)
    setShowSuccess(true)
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(
      () => setShowSuccess(false),
      SUCCESS_MESSAGE_DURATION_MS
    )
  }

  return (
    <SettingsPanel
      title={SETTINGS_LABELS.demoDataTitle}
      description={SETTINGS_LABELS.demoDataDescription}
      icon={Database}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="destructive"
          className="w-full sm:w-auto"
          onClick={() => {
            setShowSuccess(false)
            setConfirmOpen(true)
          }}
        >
          <RotateCcw size={16} />
          {SETTINGS_LABELS.resetDemoData}
        </Button>
        {showSuccess && (
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-foreground"
          >
            <CheckCircle2 size={16} className="shrink-0 text-primary" />
            {SETTINGS_LABELS.resetSuccess}
          </p>
        )}
      </div>

      <Dialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
          <Dialog.Content
            className={cn(
              "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
              "flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-sm flex-col",
              "rounded-2xl border border-border bg-surface shadow-xl focus:outline-none"
            )}
          >
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <Dialog.Title className="text-base font-semibold text-foreground">
                {SETTINGS_LABELS.resetConfirmTitle}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={SETTINGS_LABELS.resetCancel}
                >
                  <X size={18} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="px-5 pb-4 text-sm text-muted-foreground">
              {SETTINGS_LABELS.resetConfirmDescription}
            </Dialog.Description>
            <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row">
              <Button
                type="button"
                variant="destructive"
                className="flex-1"
                onClick={handleConfirm}
              >
                {SETTINGS_LABELS.resetConfirm}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmOpen(false)}
              >
                {SETTINGS_LABELS.resetCancel}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </SettingsPanel>
  )
}

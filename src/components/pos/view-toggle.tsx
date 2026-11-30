"use client"

import { LayoutGrid, List } from "lucide-react"
import { POS_TOOLBAR_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"

export type ProductViewMode = "grid" | "list"

interface ViewToggleProps {
  value: ProductViewMode
  onChange: (mode: ProductViewMode) => void
}

const OPTIONS = [
  { mode: "grid", label: POS_TOOLBAR_LABELS.gridView, Icon: LayoutGrid },
  { mode: "list", label: POS_TOOLBAR_LABELS.listView, Icon: List },
] as const

export function ViewToggle({ value, onChange }: ViewToggleProps) {
  return (
    <div
      role="group"
      aria-label={POS_TOOLBAR_LABELS.viewToggleAriaLabel}
      className="flex h-10 items-center gap-0.5 rounded-xl border border-border bg-surface-alt p-1"
    >
      {OPTIONS.map(({ mode, label, Icon }) => (
        <button
          key={mode}
          type="button"
          onClick={() => onChange(mode)}
          aria-label={label}
          aria-pressed={value === mode}
          className={cn(
            "flex h-full w-8 items-center justify-center rounded-lg transition-colors",
            value === mode
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon size={16} />
        </button>
      ))}
    </div>
  )
}

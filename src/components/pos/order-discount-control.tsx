"use client"

import { useState } from "react"
import { useCartStore } from "@/store/cart-store"
import { ORDER_DISCOUNT_LABELS } from "@/lib/checkout-labels.utils"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { DiscountSpec } from "@/types/pos.types"

type DiscountType = DiscountSpec["type"]

const TYPE_OPTIONS: { type: DiscountType; label: string; symbol: string }[] = [
  { type: "percent", label: ORDER_DISCOUNT_LABELS.percent, symbol: "%" },
  { type: "fixed", label: ORDER_DISCOUNT_LABELS.fixed, symbol: "$" },
]

export function OrderDiscountControl() {
  const current = useCartStore((s) => s.orderConfig.orderDiscount)
  const setOrderDiscount = useCartStore((s) => s.setOrderDiscount)
  const clearOrderDiscount = useCartStore((s) => s.clearOrderDiscount)

  const [type, setType] = useState<DiscountType>(current?.type ?? "percent")
  const [value, setValue] = useState<string>(
    current ? String(current.value) : ""
  )
  const [error, setError] = useState<string | null>(null)

  function handleApply() {
    const parsed = value.trim() === "" ? Number.NaN : Number(value)
    if (!Number.isFinite(parsed) || !setOrderDiscount({ type, value: parsed })) {
      setError(ORDER_DISCOUNT_LABELS.errorInvalid)
      return
    }
    setError(null)
  }

  function handleClear() {
    clearOrderDiscount()
    setValue("")
    setError(null)
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label={ORDER_DISCOUNT_LABELS.title}
          className="flex shrink-0 overflow-hidden rounded-lg border border-border"
        >
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              type="button"
              aria-label={opt.label}
              aria-pressed={type === opt.type}
              onClick={() => setType(opt.type)}
              className={cn(
                "h-8 w-8 text-xs font-medium transition-colors",
                type === opt.type
                  ? "bg-accent text-accent-fg"
                  : "bg-surface-alt text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.symbol}
            </button>
          ))}
        </div>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleApply()
          }}
          placeholder={ORDER_DISCOUNT_LABELS.valuePlaceholder}
          aria-label={ORDER_DISCOUNT_LABELS.title}
          aria-invalid={error !== null}
          className={cn(
            "h-8 min-w-0 flex-1 rounded-lg border px-2 text-xs tabular-nums",
            "bg-surface-alt text-foreground placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-1 focus:ring-accent/40",
            error ? "border-destructive" : "border-border"
          )}
        />
        <Button
          type="button"
          size="sm"
          className="h-8 px-3 text-xs"
          onClick={handleApply}
        >
          {ORDER_DISCOUNT_LABELS.apply}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-3 text-xs"
          onClick={handleClear}
          disabled={!current && value === ""}
        >
          {ORDER_DISCOUNT_LABELS.clear}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

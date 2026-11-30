"use client"

import { useCartStore } from "@/store/cart-store"
import { CART_LABELS } from "@/lib/checkout-labels.utils"
import { cn } from "@/lib/utils"

const TABLE_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1)

/** Dine-In / Takeaway toggle and table picker. F&B preset only. */
export function CartOrderType() {
  const orderConfig = useCartStore((s) => s.orderConfig)
  const setOrderType = useCartStore((s) => s.setOrderType)
  const setTableNumber = useCartStore((s) => s.setTableNumber)

  return (
    <div className="flex flex-col gap-2 border-b border-border px-4 py-3 shrink-0">
      <div className="flex gap-2">
        {(["dine-in", "takeaway"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setOrderType(t)}
            className={cn(
              "flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors",
              orderConfig.type === t
                ? "bg-accent text-accent-fg border-accent"
                : "bg-surface-alt border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {t === "dine-in" ? CART_LABELS.dineIn : CART_LABELS.takeaway}
          </button>
        ))}
      </div>
      {orderConfig.type === "dine-in" && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground shrink-0">{CART_LABELS.table}</span>
          <select
            value={orderConfig.tableNumber ?? 1}
            onChange={(e) => setTableNumber(Number(e.target.value))}
            className={cn(
              "flex-1 h-8 px-2 rounded-lg text-xs border",
              "bg-surface-alt border-border text-foreground",
              "focus:outline-none focus:ring-1 focus:ring-accent/40"
            )}
          >
            {TABLE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {CART_LABELS.table} {n}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}

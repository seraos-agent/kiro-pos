"use client"

import { Minus, Plus, Trash2 } from "lucide-react"
import type { CartItem as CartItemType } from "@/types/pos.types"
import { useCartStore } from "@/store/cart-store"
import { useUiStore } from "@/store/ui-store"
import { getAppConfig } from "@/lib/app-registry"
import { formatPrice, cn } from "@/lib/utils"

interface CartItemProps {
  item: CartItemType
}

export function CartItemRow({ item }: CartItemProps) {
  const { incrementItem, decrementItem, setNote } = useCartStore()
  const preset = useUiStore((s) => s.preset)
  const lineTotal = item.price * item.quantity

  return (
    <div className="flex flex-col gap-2 p-3 rounded-xl border border-border bg-surface">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground leading-tight">
            {item.name}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
            {formatPrice(item.price)} each
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => decrementItem(item.productId, item.variantId)}
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center",
              "bg-surface-alt border border-border",
              "text-muted-foreground hover:text-destructive hover:border-destructive transition-colors"
            )}
            aria-label="Decrease quantity"
          >
            {item.quantity === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
          </button>
          <span className="w-6 text-center text-sm font-semibold text-foreground tabular-nums">
            {item.quantity}
          </span>
          <button
            onClick={() => incrementItem(item.productId, item.variantId)}
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center",
              "bg-accent text-accent-fg hover:bg-accent/80 transition-colors"
            )}
            aria-label="Increase quantity"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>
      <div className="flex justify-end">
        <span className="text-sm font-semibold text-foreground tabular-nums">
          {formatPrice(lineTotal)}
        </span>
      </div>
      {getAppConfig(preset).features.kitchenTicket && (
        <input
          type="text"
          value={item.note ?? ""}
          onChange={(e) => setNote(item.productId, item.variantId, e.target.value)}
          placeholder="Add note (e.g. less sugar, no ice)…"
          className={cn(
            "w-full h-8 px-2.5 rounded-lg text-xs",
            "bg-surface-alt border border-border",
            "text-foreground placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-1 focus:ring-accent/40"
          )}
        />
      )}
    </div>
  )
}

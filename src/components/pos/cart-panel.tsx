"use client"
import { ShoppingCart } from "lucide-react"
import { useCartStore } from "@/store/cart-store"
import { useUiStore } from "@/store/ui-store"
import { CartItemRow } from "@/components/pos/cart-item"
import { CartSummary } from "@/components/pos/cart-summary"
import { CartOrderType } from "@/components/pos/cart-order-type"
import { getAppConfig } from "@/lib/app-registry"
import { cn } from "@/lib/utils"
interface CartPanelProps { className?: string }
export function CartPanel({ className }: CartPanelProps) {
  const { items, reset } = useCartStore()
  const preset = useUiStore((s) => s.preset)
  const { features } = getAppConfig(preset)
  const isEmpty = items.length === 0
  const header = preset === "fnb" ? "Order" : "Cart"
  return (
    <div className={cn("flex flex-col h-full bg-surface", className)}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <ShoppingCart size={16} className="text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">{header}</span>
          {items.length > 0 && <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent text-accent-fg text-xs font-bold">{items.length}</span>}
        </div>
        {!isEmpty && <button onClick={reset} className="text-xs text-muted-foreground hover:text-destructive transition-colors">Clear</button>}
      </div>
      {features.tables && <CartOrderType />}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <ShoppingCart size={36} className="text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No items yet. Tap a product to add it.</p>
          </div>
        ) : items.map((item) => (
          <CartItemRow key={item.productId + "::" + (item.variantId ?? "")} item={item} />
        ))}
      </div>
      <CartSummary />
    </div>
  )
}

"use client"
import { ShoppingCart } from "lucide-react"
import { useCartStore } from "@/store/cart-store"
import { useUiStore } from "@/store/ui-store"
import { formatPrice } from "@/lib/utils"
interface FloatingCartBarProps { onOpen: () => void }
export function FloatingCartBar({ onOpen }: FloatingCartBarProps) {
  const preset = useUiStore((s) => s.preset)
  const { items, getTotals } = useCartStore()
  const totals = getTotals(preset)
  const count = items.reduce((s, i) => s + i.quantity, 0)
  if (count === 0) return null
  return (
    <button onClick={onOpen} className="fixed bottom-4 left-4 right-4 z-30 md:hidden flex items-center justify-between px-4 py-3 rounded-2xl bg-accent text-accent-fg shadow-lg">
      <div className="flex items-center gap-2">
        <ShoppingCart size={18} />
        <span className="text-sm font-semibold">{count} item{count !== 1 ? "s" : ""}</span>
      </div>
      <span className="text-sm font-bold tabular-nums">{formatPrice(totals.grandTotal)}</span>
    </button>
  )
}

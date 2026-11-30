"use client"

import { useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import type { Product, Variant } from "@/types/pos.types"
import { useCartStore } from "@/store/cart-store"
import { formatPrice, cn } from "@/lib/utils"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface VariantModalProps {
  product: Product | null
  open: boolean
  onClose: () => void
}

export function VariantModal({ product, open, onClose }: VariantModalProps) {
  const addItem = useCartStore((s) => s.addItem)
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null)

  if (!product || !product.variants) return null

  const variants = product.variants
  const active: Variant = selectedVariant ?? variants[0]

  function handleConfirm() {
    if (!product) return
    addItem(product, active.id)
    setSelectedVariant(null)
    onClose()
  }

  function handleClose() {
    setSelectedVariant(null)
    onClose()
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "w-full max-w-sm rounded-2xl bg-surface border border-border p-5 shadow-xl",
            "focus:outline-none"
          )}
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-foreground">
                {product.name}
              </Dialog.Title>
              <p className="text-xs text-muted-foreground mt-0.5">
                Choose an option
              </p>
            </div>
            <Dialog.Close asChild>
              <button
                onClick={handleClose}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex flex-col gap-2 mb-5">
            {variants.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedVariant(v)}
                className={cn(
                  "flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-colors",
                  active.id === v.id
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border bg-surface-alt text-foreground hover:bg-border"
                )}
              >
                <span>{v.name}</span>
                <span className="tabular-nums">{formatPrice(v.price)}</span>
              </button>
            ))}
          </div>

          <Button onClick={handleConfirm} className="w-full">
            Add to Cart — {formatPrice(active.price)}
          </Button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

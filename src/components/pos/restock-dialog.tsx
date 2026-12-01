"use client"

import { useState } from "react"
import type { FormEvent } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RESTOCK_LABELS } from "@/lib/pos-labels.utils"
import { parseRestockQuantity } from "@/lib/product-form.utils"
import { cn } from "@/lib/utils"
import { useCatalogStore } from "@/store/catalog-store"
import type { Product } from "@/types/pos.types"

const DEFAULT_RESTOCK_QUANTITY = "10"

interface RestockDialogProps {
  product: Product
  open: boolean
  onOpenChange: (open: boolean) => void
}

function RestockForm({ product, onDone }: { product: Product; onDone: () => void }) {
  const restockProduct = useCatalogStore((s) => s.restockProduct)
  const [raw, setRaw] = useState(DEFAULT_RESTOCK_QUANTITY)
  const [hasError, setHasError] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const quantity = parseRestockQuantity(raw)
    if (quantity === null || !restockProduct(product.id, quantity)) {
      setHasError(true)
      return
    }
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col">
      <label className="flex flex-col gap-1.5 px-5 pb-4 text-sm text-foreground">
        {RESTOCK_LABELS.quantity}
        <input
          type="text"
          inputMode="numeric"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value)
            setHasError(false)
          }}
          aria-invalid={hasError}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          className="h-10 w-full rounded-lg border border-border bg-surface-alt px-3 text-sm tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
        />
        {hasError && (
          <span role="alert" className="text-xs text-destructive">
            {RESTOCK_LABELS.error}
          </span>
        )}
      </label>
      <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row-reverse">
        <Button type="submit" className="flex-1">
          {RESTOCK_LABELS.submit}
        </Button>
        <Button type="button" variant="outline" className="flex-1" onClick={onDone}>
          {RESTOCK_LABELS.cancel}
        </Button>
      </div>
    </form>
  )
}

export function RestockDialog({ product, open, onOpenChange }: RestockDialogProps) {
  // Read the live stock so the description updates after a restock.
  const stock = useCatalogStore(
    (s) => s.allProducts.find((p) => p.id === product.id)?.stock ?? product.stock
  )

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "flex w-[calc(100vw-1rem)] max-w-sm flex-col",
            "rounded-2xl border border-border bg-surface shadow-xl focus:outline-none"
          )}
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold text-foreground">
                {RESTOCK_LABELS.title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 truncate text-sm text-muted-foreground tabular-nums">
                {RESTOCK_LABELS.description(product.name, stock)}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={RESTOCK_LABELS.cancel}
                className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          <RestockForm product={product} onDone={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

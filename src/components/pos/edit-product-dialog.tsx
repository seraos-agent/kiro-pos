"use client"

import { useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { ProductForm } from "@/components/pos/product-form"
import { Button } from "@/components/ui/button"
import { ADD_PRODUCT_LABELS, EDIT_PRODUCT_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"
import { useCatalogStore, type DeleteProductResult } from "@/store/catalog-store"
import type { Product } from "@/types/pos.types"

interface EditProductDialogProps {
  product: Product
  open: boolean
  onOpenChange: (open: boolean) => void
}

function deleteErrorMessage(result: DeleteProductResult): string | null {
  switch (result) {
    case "ok":
      return null
    case "in-cart":
      return EDIT_PRODUCT_LABELS.errors.deleteInCart
    case "on-hold":
      return EDIT_PRODUCT_LABELS.errors.deleteOnHold
    case "not-found":
      return EDIT_PRODUCT_LABELS.errors.notFound
  }
}

export function EditProductDialog({ product, open, onOpenChange }: EditProductDialogProps) {
  const deleteProduct = useCatalogStore((s) => s.deleteProduct)
  const stock = useCatalogStore(
    (s) => s.allProducts.find((p) => p.id === product.id)?.stock ?? product.stock
  )
  const [confirming, setConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function close() {
    setConfirming(false)
    setDeleteError(null)
    onOpenChange(false)
  }

  function handleDelete() {
    const message = deleteErrorMessage(deleteProduct(product.id))
    if (message) setDeleteError(message)
    else close()
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-md flex-col",
            "rounded-2xl border border-border bg-surface shadow-xl focus:outline-none"
          )}
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold text-foreground">
                {confirming ? EDIT_PRODUCT_LABELS.deleteTitle(product.name) : EDIT_PRODUCT_LABELS.title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-sm text-muted-foreground">
                {confirming
                  ? EDIT_PRODUCT_LABELS.deleteDescription
                  : EDIT_PRODUCT_LABELS.description(product.name, stock)}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={ADD_PRODUCT_LABELS.close}
                className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          {/* The form stays mounted (only hidden) so cancelling a delete keeps the edits typed so far. */}
          <div className={cn("min-h-0 flex-1 flex-col", confirming ? "hidden" : "flex")}>
            <ProductForm
              product={product}
              onDone={close}
              onRequestDelete={() => {
                setDeleteError(null)
                setConfirming(true)
              }}
            />
          </div>

          {confirming && (
            <div className="flex flex-col">
              {deleteError && (
                <p role="alert" className="px-5 pb-4 text-sm text-destructive">
                  {deleteError}
                </p>
              )}
              <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row">
                <Button type="button" variant="destructive" className="flex-1" onClick={handleDelete}>
                  {EDIT_PRODUCT_LABELS.deleteConfirm}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setConfirming(false)
                    setDeleteError(null)
                  }}
                >
                  {EDIT_PRODUCT_LABELS.deleteKeep}
                </Button>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

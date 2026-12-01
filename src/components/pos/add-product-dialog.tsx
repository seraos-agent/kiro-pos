"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { ProductForm } from "@/components/pos/product-form"
import { STORE_NAMES } from "@/lib/checkout-labels.utils"
import { ADD_PRODUCT_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"
import { useUiStore } from "@/store/ui-store"

interface AddProductDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AddProductDialog({ open, onOpenChange }: AddProductDialogProps) {
  const preset = useUiStore((s) => s.preset)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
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
                {ADD_PRODUCT_LABELS.title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-sm text-muted-foreground">
                {ADD_PRODUCT_LABELS.description(STORE_NAMES[preset])}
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
          <ProductForm onDone={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

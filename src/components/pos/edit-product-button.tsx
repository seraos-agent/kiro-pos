"use client"

import { useState } from "react"
import { Pencil } from "lucide-react"
import { EditProductDialog } from "@/components/pos/edit-product-dialog"
import { PRODUCT_ACTION_BUTTON_CLASS } from "@/components/pos/restock-button"
import { EDIT_PRODUCT_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"
import type { Product } from "@/types/pos.types"

interface EditProductButtonProps {
  product: Product
  className?: string
}

/** Small round button that opens the edit dialog. Sits next to the product card, never inside it. */
export function EditProductButton({ product, className }: EditProductButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label={EDIT_PRODUCT_LABELS.buttonAriaLabel(product.name)}
        title={EDIT_PRODUCT_LABELS.buttonAriaLabel(product.name)}
        onClick={() => setOpen(true)}
        className={cn(PRODUCT_ACTION_BUTTON_CLASS, className)}
      >
        <Pencil size={13} aria-hidden="true" />
      </button>
      <EditProductDialog product={product} open={open} onOpenChange={setOpen} />
    </>
  )
}

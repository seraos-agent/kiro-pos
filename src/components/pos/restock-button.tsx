"use client"

import { useState } from "react"
import { PackagePlus } from "lucide-react"
import { RestockDialog } from "@/components/pos/restock-dialog"
import { RESTOCK_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"
import type { Product } from "@/types/pos.types"

/** Look shared by the small round action buttons that sit beside a product card. */
export const PRODUCT_ACTION_BUTTON_CLASS = cn(
  "flex size-7 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground shadow-sm transition-all",
  "hover:border-accent hover:bg-accent hover:text-accent-fg focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
  // Visible on hover for mouse users, always visible on touch screens.
  "opacity-0 group-hover/card:opacity-100 pointer-coarse:opacity-100"
)

interface RestockButtonProps {
  product: Product
  className?: string
}

/** Small round button that opens the restock dialog. Sits next to the product card, never inside it. */
export function RestockButton({ product, className }: RestockButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label={RESTOCK_LABELS.buttonAriaLabel(product.name)}
        title={RESTOCK_LABELS.buttonAriaLabel(product.name)}
        onClick={() => setOpen(true)}
        className={cn(PRODUCT_ACTION_BUTTON_CLASS, className)}
      >
        <PackagePlus size={14} aria-hidden="true" />
      </button>
      <RestockDialog product={product} open={open} onOpenChange={setOpen} />
    </>
  )
}

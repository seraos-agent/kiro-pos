import { EditProductButton } from "@/components/pos/edit-product-button"
import { RestockButton } from "@/components/pos/restock-button"
import { cn } from "@/lib/utils"
import type { Product } from "@/types/pos.types"

interface ProductActionsProps {
  product: Product
  className?: string
}

/** Edit and restock buttons for a product card. The parent positions it. */
export function ProductActions({ product, className }: ProductActionsProps) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <EditProductButton product={product} />
      <RestockButton product={product} />
    </div>
  )
}

"use client"

import { useCatalogStore } from "@/store/catalog-store"
import { ProductCard } from "@/components/pos/product-card"
import type { ProductViewMode } from "@/components/pos/view-toggle"

interface ProductGridProps {
  viewMode: ProductViewMode
}

export function ProductGrid({ viewMode }: ProductGridProps) {
  const products = useCatalogStore((s) => s.products)

  return (
    <div className="h-full overflow-y-auto px-4 pb-4">
      {products.length === 0 ? (
        <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
          No products found.
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} viewMode="grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  )
}

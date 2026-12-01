"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import type { Product } from "@/types/pos.types"
import { ProductThumb } from "@/components/pos/product-thumb"
import { useCartStore } from "@/store/cart-store"
import { formatPrice, cn } from "@/lib/utils"
import { PRODUCT_CARD_LABELS, SCAN_LABELS } from "@/lib/pos-labels.utils"
import { VariantModal } from "@/components/pos/variant-modal"
import { ProductActions } from "@/components/pos/product-actions"

interface ProductCardProps {
  product: Product
  viewMode: "grid" | "list"
}

function effectivePrice(product: Product): number {
  if (!product.discount) return product.basePrice
  if (product.discount.type === "percent") {
    return product.basePrice * (1 - product.discount.value / 100)
  }
  return Math.max(0, product.basePrice - product.discount.value)
}

export function ProductCard({ product, viewMode }: ProductCardProps) {
  const [variantOpen, setVariantOpen] = useState(false)
  const addItem = useCartStore((s) => s.addItem)
  const isOos = product.stock === 0
  const isLowStock = product.stock > 0 && product.stock <= 5
  const discounted = !!product.discount
  const price = effectivePrice(product)
  const variantCount = product.variants?.length ?? 0
  const hasVariants = variantCount > 0

  const discountLabel = product.discount
    ? product.discount.type === "percent"
      ? PRODUCT_CARD_LABELS.discountPercent(product.discount.value)
      : PRODUCT_CARD_LABELS.discountFixed(formatPrice(product.discount.value))
    : null

  function handleTap() {
    if (isOos) return
    if (hasVariants) {
      setVariantOpen(true)
    } else {
      addItem(product)
    }
  }

  const variantModal = (
    <VariantModal
      product={product}
      open={variantOpen}
      onClose={() => setVariantOpen(false)}
    />
  )

  if (viewMode === "list") {
    return (
      <div className="group/card relative">
        <button
          onClick={handleTap}
          disabled={isOos}
          className={cn(
            "group w-full flex items-center gap-3.5 p-2.5 pr-[5.25rem] rounded-xl border border-border",
            "bg-surface hover:bg-surface-alt hover:border-accent/40 transition-colors text-left",
            isOos && "opacity-40 pointer-events-none"
          )}
        >
          <ProductThumb
            product={product}
            iconSize={24}
            className="shrink-0 w-14 h-14 rounded-lg"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{product.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {product.category}
              {hasVariants && (
                <span className="text-accent"> · {PRODUCT_CARD_LABELS.sizes(variantCount)}</span>
              )}
              {product.barcode && (
                <span className="tabular-nums"> · {SCAN_LABELS.barcodeLine(product.barcode)}</span>
              )}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-semibold text-foreground tabular-nums">
              {formatPrice(price)}
            </p>
            {discounted && (
              <p className="text-xs text-muted-foreground line-through tabular-nums">
                {formatPrice(product.basePrice)}
              </p>
            )}
            {isOos && (
              <span className="text-xs text-destructive font-medium">
                {PRODUCT_CARD_LABELS.outOfStock}
              </span>
            )}
            {isLowStock && (
              <span className="text-xs text-warning font-medium">
                {PRODUCT_CARD_LABELS.lowStock(product.stock)}
              </span>
            )}
          </div>
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-alt text-muted-foreground transition-colors group-hover:bg-accent group-hover:text-accent-fg"
          >
            <Plus size={14} />
          </span>
        </button>
        <ProductActions
          product={product}
          className="absolute right-2.5 top-1/2 -translate-y-1/2"
        />
        {variantModal}
      </div>
    )
  }

  return (
    <div className="group/card relative">
      <button
        onClick={handleTap}
        disabled={isOos}
        className={cn(
          "group flex h-full w-full flex-col rounded-2xl border border-border bg-surface",
          "hover:border-accent/40 hover:shadow-md transition-all text-left overflow-hidden",
          isOos && "opacity-40 pointer-events-none"
        )}
      >
        {/* Photo */}
        <div className="relative">
          <ProductThumb
            product={product}
            iconSize={36}
            className="w-full aspect-[4/3]"
            imageClassName="transition-transform duration-300 ease-out group-hover:scale-105"
          />
          {discountLabel && (
            <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-fg tabular-nums shadow-sm">
              {discountLabel}
            </span>
          )}
          {isOos && (
            <span className="absolute right-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
              {PRODUCT_CARD_LABELS.outOfStock}
            </span>
          )}
          {isLowStock && (
            <span className="absolute right-2 top-2 rounded-full bg-warning px-2 py-0.5 text-[10px] font-bold text-black shadow-sm tabular-nums">
              {PRODUCT_CARD_LABELS.lowStock(product.stock)}
            </span>
          )}
          {hasVariants && (
            <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
              {PRODUCT_CARD_LABELS.sizes(variantCount)}
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-0.5 p-3">
          <p className="text-sm font-semibold text-foreground leading-tight line-clamp-1">
            {product.name}
          </p>
          <p className="text-xs text-muted-foreground">{product.category}</p>
          {product.barcode && (
            <p className="text-[10px] text-muted-foreground/80 tabular-nums">
              {SCAN_LABELS.barcodeLine(product.barcode)}
            </p>
          )}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold text-foreground tabular-nums">
                {formatPrice(price)}
              </span>
              {discounted && (
                <span className="text-xs text-muted-foreground line-through tabular-nums">
                  {formatPrice(product.basePrice)}
                </span>
              )}
            </div>
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-alt text-muted-foreground transition-colors group-hover:bg-accent group-hover:text-accent-fg"
            >
              <Plus size={14} />
            </span>
          </div>
        </div>
      </button>
      {/* Overlay sized like the photo (4:3), so the button sits at the photo's bottom-right corner. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/3]">
        <ProductActions product={product} className="pointer-events-auto absolute bottom-2 right-2" />
      </div>
      {variantModal}
    </div>
  )
}

"use client"

import { useState } from "react"
import type { Product } from "@/types/pos.types"
import { ProductIcon } from "@/components/pos/product-icon"
import { cn } from "@/lib/utils"

interface ProductThumbProps {
  product: Product
  iconSize: number
  className?: string
  imageClassName?: string
}

/** Product photo with an automatic soft gradient + icon fallback when the image fails. */
export function ProductThumb({ product, iconSize, className, imageClassName }: ProductThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = !!product.imageUrl && failedUrl !== product.imageUrl

  return (
    <div className={cn("relative overflow-hidden bg-surface-alt", className)}>
      {showImage ? (
        // Plain <img> on purpose: remote Unsplash URLs with a graceful onError fallback.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          draggable={false}
          onError={() => setFailedUrl(product.imageUrl ?? null)}
          className={cn("absolute inset-0 size-full object-cover", imageClassName)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-accent/20 via-surface-alt to-border">
          <ProductIcon name={product.icon} size={iconSize} className="text-accent/80" />
        </div>
      )}
    </div>
  )
}

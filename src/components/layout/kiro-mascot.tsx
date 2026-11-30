"use client"

import { useState } from "react"
import { KiroMascotSvg } from "@/components/layout/kiro-mascot-svg"
import { cn } from "@/lib/utils"

/** Drop the official mascot (transparent PNG) here to replace the built-in SVG automatically. */
export const MASCOT_IMAGE_SRC = "/brand/kiro-mascot.png"

interface KiroMascotProps {
  className?: string
}

/** Kiro mascot. Uses the brand image when present, otherwise the built-in SVG. */
export function KiroMascot({ className }: KiroMascotProps) {
  const [imageFailed, setImageFailed] = useState(false)

  if (imageFailed) return <KiroMascotSvg className={className} />

  return (
    // Plain <img> so a missing file falls back to the SVG via onError.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={MASCOT_IMAGE_SRC}
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => setImageFailed(true)}
      className={cn("size-6 object-contain", className)}
    />
  )
}

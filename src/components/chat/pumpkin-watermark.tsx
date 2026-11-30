"use client"

import { useId } from "react"
import { cn } from "@/lib/utils"

interface PumpkinWatermarkProps {
  /** Adds two mini bats around the pumpkin (used for longer replies with a Result Card). */
  withBats?: boolean
  className?: string
}

const BAT_PATH =
  "M 12 8.8 L 13.1 8.5 L 13.9 6.2 L 14.5 9.1 C 17.2 6.8, 20.4 6.6, 23 7.6 C 21.4 9.7, 21.1 12.1, 21.6 14.3 Q 19.4 12.6, 17.5 14.5 Q 15.7 13.1, 14.0 15.0 Q 12.9 14.3, 12 17.2 Q 11.1 14.3, 10.0 15.0 Q 8.3 13.1, 6.5 14.5 Q 4.6 12.6, 2.4 14.3 C 2.9 12.1, 2.6 9.7, 1 7.6 C 3.6 6.6, 6.8 6.8, 9.5 9.1 L 10.1 6.2 L 10.9 8.5 Z"

/**
 * Faint one-color jack-o'-lantern watermark for Kiro's parchment bubble (Dark mode only).
 * Fixed size, never intercepts clicks, and sits behind the bubble text.
 */
export function PumpkinWatermark({ withBats = false, className }: PumpkinWatermarkProps) {
  const maskId = `pw-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const pumpkinOffset = withBats ? 14 : 0

  return (
    <svg
      viewBox={withBats ? "0 0 76 48" : "0 0 48 48"}
      fill="currentColor"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute bottom-3 right-12 hidden h-12 text-[#7A4E2D] opacity-[0.14] dark:block",
        withBats ? "w-19" : "w-12",
        className
      )}
    >
      <defs>
        <mask id={maskId}>
          <rect width="76" height="48" fill="white" />
          {/* carved face */}
          <path d="M15.5 23.5 L19 18.5 L22.5 23.5 Z M25.5 23.5 L29 18.5 L32.5 23.5 Z" fill="black" />
          <path d="M14 31 Q24 42 34 31 Q24 37 14 31 Z" fill="black" />
        </mask>
      </defs>
      <g transform={`translate(${pumpkinOffset} 0)`}>
        <g mask={`url(#${maskId})`}>
          <ellipse cx="24" cy="28" rx="9" ry="13" />
          <ellipse cx="16" cy="28" rx="9" ry="12" />
          <ellipse cx="32" cy="28" rx="9" ry="12" />
        </g>
        <path d="M22 11 Q22.5 6 27 4 L28.5 6.5 Q25.5 8 25.5 12 Z" />
      </g>
      {withBats && (
        <>
          <path d={BAT_PATH} transform="translate(0 6) scale(0.6)" />
          <path d={BAT_PATH} transform="translate(58 14) scale(0.5)" />
        </>
      )}
    </svg>
  )
}

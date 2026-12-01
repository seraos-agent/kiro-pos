"use client"

import { useId } from "react"
import { cn } from "@/lib/utils"

interface CandleIconProps {
  className?: string
  /** Static candle: no pulsing glow, no flicker, no flame glow. Used for small list icons. */
  still?: boolean
}

/** Melted top edge with uneven drips running down the sides. */
const DRIP_PATH =
  "M6.4 25 C6.4 23 10.6 21.8 16 21.8 C21.4 21.8 25.6 23 25.6 25 L25.6 26.8 C25.6 28.4 24.6 28.7 24.3 27.4 C24 31.2 22.2 31.6 21.9 28.9 C21.6 27.8 20.6 28 20.4 29.2 C20.1 34.6 18 34.8 17.8 30.4 C17.6 28.8 16.2 28.8 15.8 30 C15.4 31.4 14 31.4 13.8 29.6 C13.6 28.2 12.4 28.2 12.2 29.8 C11.9 36.4 9.6 36.6 9.4 31 C9.3 28.8 7.8 29 6.6 27.6 Z"
const BODY_PATH = "M6.8 25.6 L6.6 41.4 Q16 43.8 25.4 41.4 L25.2 25.6 Z"
const PUDDLE_PATH =
  "M3.5 43.6 C3 41.4 6 40.5 8 41 C9.2 39.9 10.8 40.4 11.6 40.9 L20.4 40.9 C21.6 40.3 23.2 40.2 24 41.1 C26.2 40.6 29.2 41.6 28.4 43.7 C27.4 45.6 21.2 46.4 16 46.4 C10.6 46.4 4.4 45.6 3.5 43.6 Z"

/**
 * Melted wax candle with a living flame, matching the candles in the Kiroween wallpaper.
 * Shaded like a cylinder for a 3D look. The flame flickers and the warm glow pulses.
 */
export function CandleIcon({ className, still = false }: CandleIconProps) {
  // useId output contains ":" which breaks url(#id) references.
  const id = `candle-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const ref = (name: string): string => `url(#${id}-${name})`

  return (
    <svg
      viewBox="0 0 32 48"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-auto overflow-visible", className)}
    >
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFC266" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#FF9A2E" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FF8A1F" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-wax`} cx="38%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="45%" stopColor="#F3E6CD" />
          <stop offset="100%" stopColor="#BFA987" />
        </radialGradient>
        {/* Violet candle body, shaded like a cylinder */}
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2E1A5C" />
          <stop offset="20%" stopColor="#5B3BB0" />
          <stop offset="42%" stopColor="#9A7BFF" />
          <stop offset="78%" stopColor="#5A3CB2" />
          <stop offset="100%" stopColor="#2A1755" />
        </linearGradient>
        {/* White melted wax for the drips */}
        <linearGradient id={`${id}-drip`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#BBA482" />
          <stop offset="20%" stopColor="#EEDFC3" />
          <stop offset="42%" stopColor="#FFFAEE" />
          <stop offset="78%" stopColor="#E5D3B3" />
          <stop offset="100%" stopColor="#AE9572" />
        </linearGradient>
        <linearGradient id={`${id}-warm`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFB24D" stopOpacity="0.6" />
          <stop offset="60%" stopColor="#FFB24D" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-pool`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#FFE4B0" />
          <stop offset="100%" stopColor="#E7C890" />
        </radialGradient>
        <linearGradient id={`${id}-fo`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FF6A1A" />
          <stop offset="60%" stopColor="#FF9A26" />
          <stop offset="100%" stopColor="#FFC04D" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${id}-fm`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFB02E" />
          <stop offset="100%" stopColor="#FFE780" />
        </linearGradient>
        <linearGradient id={`${id}-fc`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFF6C4" />
        </linearGradient>
      </defs>

      {/* Warm halo, pulsing (animated candle only) */}
      {!still && (
        <ellipse
          cx="16"
          cy="16"
          rx="15"
          ry="14"
          fill={ref("glow")}
          className="origin-center [transform-box:fill-box] animate-[candle-glow_1.8s_ease-in-out_infinite]"
        />
      )}

      {/* Wax puddle, body, melted top */}
      <path d={PUDDLE_PATH} fill={ref("wax")} />
      <path d={BODY_PATH} fill={ref("body")} />
      <path d={BODY_PATH} fill={ref("warm")} />
      <path d={DRIP_PATH} fill={ref("drip")} />
      <path d={DRIP_PATH} fill={ref("warm")} />
      <ellipse cx="16" cy="24.4" rx="8" ry="2" fill={ref("pool")} />
      {/* Specular highlight on the left side of the violet body */}
      <path d="M8.3 32 L8.2 39.8" stroke="#D9CCFF" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />

      {/* Wick */}
      <path d="M16 24.4 Q15.7 22.8 16.2 21.4" stroke="#2A1A12" strokeWidth="1" strokeLinecap="round" />

      {/* Flame: three layers flickering at different speeds, anchored at the wick */}
      <g className={cn("origin-bottom [transform-box:fill-box]", !still && "[filter:drop-shadow(0_0_2px_rgba(255,150,40,0.9))]")}>
        <g className={cn("origin-bottom [transform-box:fill-box]", !still && "animate-[flame-flicker_0.22s_ease-in-out_infinite_alternate]")}>
          <path
            d="M16 7 C17.6 10 20 12.2 20 15.8 C20 18.8 18.2 20.9 16 20.9 C13.8 20.9 12 18.8 12 15.8 C12 13.4 13.4 12.2 14.1 10.5 C14.7 11.7 15.1 12.3 15.5 12.9 C15.3 10.8 15.4 8.8 16 7 Z"
            fill={ref("fo")}
          />
        </g>
        <g className={cn("origin-bottom [transform-box:fill-box]", !still && "animate-[flame-flicker_0.17s_ease-in-out_infinite_alternate-reverse]")}>
          <path
            d="M16 10.8 C17.1 12.8 18.4 14.3 18.4 16.6 C18.4 18.6 17.3 19.9 16 19.9 C14.7 19.9 13.6 18.6 13.6 16.6 C13.6 14.6 15 13.2 16 10.8 Z"
            fill={ref("fm")}
          />
        </g>
        <g className={cn("origin-bottom [transform-box:fill-box]", !still && "animate-[flame-core_0.13s_ease-in-out_infinite_alternate]")}>
          <path
            d="M16 14.6 C16.6 15.8 17.2 16.7 17.2 17.8 C17.2 18.8 16.7 19.5 16 19.5 C15.3 19.5 14.8 18.8 14.8 17.8 C14.8 16.7 15.4 15.8 16 14.6 Z"
            fill={ref("fc")}
          />
        </g>
      </g>
    </svg>
  )
}

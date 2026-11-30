"use client"

import { useId } from "react"
import { cn } from "@/lib/utils"

interface PumpkinClearButtonProps {
  onClick: () => void
  /** True while the burn runs: the pumpkin ignites and breathes fire. */
  burning: boolean
  ariaLabel: string
  title?: string
  className?: string
}

const PUMPKIN_SRC = "/pumpkin-idle.png"

/** Embers launched from the pumpkin toward the chat bubbles. Literal classes so Tailwind emits them. */
const EMBERS: readonly string[] = [
  "left-[30%] [--ember-x:-26px] [--ember-y:-120px] [animation-delay:40ms]",
  "left-[45%] [--ember-x:-8px] [--ember-y:-150px] [animation-delay:90ms]",
  "left-[55%] [--ember-x:14px] [--ember-y:-135px] [animation-delay:20ms]",
  "left-[65%] [--ember-x:30px] [--ember-y:-110px] [animation-delay:140ms]",
  "left-[40%] [--ember-x:-36px] [--ember-y:-95px] [animation-delay:190ms]",
  "left-[60%] [--ember-x:6px] [--ember-y:-165px] [animation-delay:230ms]",
]

/** Teardrop flame shape in a 40x64 box, tip at the top, base at the bottom. */
const FLAME_PATH =
  "M20 1 C24 12 35 21 35 39 C35 53 28.5 63 20 63 C11.5 63 5 53 5 39 C5 30 9.5 24 12 15 C14.5 21 16.5 23 18 26 C17.5 17 17.5 9 20 1 Z"

function Flame({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 40 64" aria-hidden="true" className="h-16 w-10 overflow-visible">
      <defs>
        <linearGradient id={`${id}-outer`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FF3B0F" />
          <stop offset="60%" stopColor="#FF6A13" />
          <stop offset="100%" stopColor="#FF9A1F" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${id}-mid`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FF8A12" />
          <stop offset="100%" stopColor="#FFC229" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={`${id}-core`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFF6C2" />
          <stop offset="100%" stopColor="#FFD83A" />
        </linearGradient>
      </defs>
      {/* Outer red-orange tongue */}
      <g className="origin-bottom animate-[flame-flicker_0.2s_ease-in-out_infinite_alternate]">
        <path d={FLAME_PATH} fill={`url(#${id}-outer)`} />
      </g>
      {/* Bright orange middle */}
      <g className="origin-bottom animate-[flame-flicker_0.16s_ease-in-out_infinite_alternate-reverse]">
        <path d={FLAME_PATH} fill={`url(#${id}-mid)`} transform="translate(7.5 17) scale(0.62)" />
      </g>
      {/* Hot yellow core */}
      <g className="origin-bottom animate-[flame-core_0.12s_ease-in-out_infinite_alternate]">
        <path d={FLAME_PATH} fill={`url(#${id}-core)`} transform="translate(12.5 32) scale(0.37)" />
      </g>
    </svg>
  )
}

/**
 * Dark-mode clear-chat button: a jack-o'-lantern that breathes fire while the chat burns away.
 */
export function PumpkinClearButton({
  onClick,
  burning,
  ariaLabel,
  title,
  className,
}: PumpkinClearButtonProps) {
  // useId output contains ":" which breaks url(#id) references.
  const flameId = `flame-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={burning}
      aria-label={ariaLabel}
      title={title}
      className={cn(
        "group relative size-9 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-default",
        className
      )}
    >
      {/* Plain <img>: tiny static sprite, no next/image optimization needed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={PUMPKIN_SRC}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={cn(
          "relative z-10 size-8 object-contain opacity-100 transition-transform duration-200",
          burning
            ? "animate-[pumpkin-ignite_0.85s_ease-out] [filter:brightness(1.35)_saturate(1.6)_drop-shadow(0_0_16px_rgba(255,105,15,0.95))]"
            : "drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)] group-hover:scale-110"
        )}
      />
      {burning && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[55%] z-20 flex justify-center">
          {/* Fire burst out of the pumpkin's top, rising above the input box. */}
          <span className="block origin-bottom animate-[flame-burst_0.85s_ease-out_forwards] [filter:drop-shadow(0_0_10px_rgba(255,110,20,0.85))]">
            <Flame id={flameId} />
          </span>
          {EMBERS.map((ember) => (
            <span
              key={ember}
              className={cn(
                "absolute bottom-4 size-1.5 rounded-full bg-[#FFB020] opacity-0 shadow-[0_0_6px_2px_rgba(255,120,20,0.9)] animate-[ember-rise_0.75s_ease-out_forwards]",
                ember
              )}
            />
          ))}
        </span>
      )}
    </button>
  )
}

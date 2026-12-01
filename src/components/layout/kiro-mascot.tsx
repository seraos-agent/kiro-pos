import { cn } from "@/lib/utils"

/** Official mascot (ghost at the register), cut from the Kiro POS logo with a transparent background. */
export const MASCOT_IMAGE_SRC = "/brand/kiro-mascot.png"

interface KiroMascotProps {
  /** Size the mascot with a height plus `w-auto` (or a width plus `h-auto`); the art is wider than tall. */
  className?: string
}

/**
 * Kiro mascot. Rendered as a plain <img> with no load-error fallback, so it never races hydration
 * and always shows. Dark mode adds a soft purple glow so the navy register stays readable.
 */
export function KiroMascot({ className }: KiroMascotProps) {
  return (
    // Plain <img>: small static brand asset, no next/image optimization needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={MASCOT_IMAGE_SRC}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn(
        "h-6 w-auto shrink-0 select-none object-contain",
        "dark:[filter:drop-shadow(0_0_1px_rgba(167,139,250,0.95))_drop-shadow(0_0_5px_rgba(124,92,255,0.7))]",
        className
      )}
    />
  )
}

import { KiroMascot } from "@/components/layout/kiro-mascot"
import { BRAND_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"

interface BrandLockupProps {
  className?: string
}

/** Four-point sparkle that replaces the dot of the "i" in the wordmark. */
function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M6 0 C6.5 3.6 8.4 5.5 12 6 C8.4 6.5 6.5 8.4 6 12 C5.5 8.4 3.6 6.5 0 6 C3.6 5.5 5.5 3.6 6 0 Z" />
    </svg>
  )
}

/**
 * Kiro POS lockup matching the official logo: mascot, then "Kiro" stacked over a "POS" pill.
 * The "i" is a dotless glyph with a purple sparkle as its dot. The visual text is aria-hidden;
 * assistive tech reads the aria-label instead of "Kıro".
 */
export function BrandLockup({ className }: BrandLockupProps) {
  return (
    <div
      role="img"
      aria-label={BRAND_LABELS.logoAriaLabel}
      className={cn("flex items-center gap-1", className)}
    >
      <KiroMascot className="h-10 w-auto" />
      <span aria-hidden="true" className="mt-1.5 flex select-none flex-col items-center">
        <span className="font-brand text-[23px] font-black leading-none tracking-tight text-foreground">
          {BRAND_LABELS.nameLead}
          <span className="relative inline-block">
            {BRAND_LABELS.nameDotless}
            <Sparkle className="absolute -top-[0.13em] left-1/2 size-[0.44em] -translate-x-1/2 text-brand dark:drop-shadow-[0_0_3px_rgba(124,92,255,0.9)]" />
          </span>
          {BRAND_LABELS.nameTail}
        </span>
        <span className="-mt-px rounded-full bg-brand px-2 py-0.5 font-brand text-[11px] font-black leading-[1.15] tracking-wide text-white dark:shadow-[0_0_10px_rgba(124,92,255,0.65)]">
          {BRAND_LABELS.badge}
        </span>
      </span>
    </div>
  )
}

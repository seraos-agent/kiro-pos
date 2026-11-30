import { KiroMascot } from "@/components/layout/kiro-mascot"
import { BRAND_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"

interface BrandLockupProps {
  className?: string
}

export function BrandLockup({ className }: BrandLockupProps) {
  return (
    <div
      className={cn("flex items-center gap-2", className)}
      aria-label={BRAND_LABELS.logoAriaLabel}
    >
      <KiroMascot className="size-9" />
      <span className="relative font-brand text-[22px] font-extrabold leading-none tracking-tight text-foreground">
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className="absolute -top-2 left-0 size-2.5 text-brand"
          fill="currentColor"
        >
          <path d="M6 0l1.3 4.7L12 6 7.3 7.3 6 12 4.7 7.3 0 6l4.7-1.3L6 0Z" />
        </svg>
        {BRAND_LABELS.name}
      </span>
      <span className="rounded-full bg-brand px-2.5 py-1 font-brand text-xs font-extrabold leading-none text-white">
        {BRAND_LABELS.badge}
      </span>
    </div>
  )
}

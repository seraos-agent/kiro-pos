import { cn } from "@/lib/utils"

interface KiroMascotProps {
  className?: string
}

const INK = "#18132B"
const BODY = "#FFFFFF"
const REGISTER = "#3B3170"
const SCREEN = "#2A2250"
const SPARK = "#8F7BFF"
const ACCENT = "#7C5CFF"

/**
 * Kiro ghost mascot working a cash register. Fixed brand colors so it reads
 * the same on Light and Dark Kiroween backgrounds.
 */
export function KiroMascotSvg({ className }: KiroMascotProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      strokeLinejoin="round"
      strokeLinecap="round"
      className={cn("size-6", className)}
    >
      {/* excitement strokes */}
      <path d="M33 7.5l1.6 2.8M38.5 10.5l2.6 1.8" stroke={ACCENT} strokeWidth="2" />

      {/* ghost */}
      <path
        d="M7 37.5V18a11 11 0 0 1 22 0v19.5q-1.83 2-3.67 0q-1.83-2-3.67 0q-1.83 2-3.66 0q-1.84-2-3.67 0q-1.83 2-3.66 0q-1.84-2-3.67 0Z"
        fill={BODY}
        stroke={INK}
        strokeWidth="1.8"
      />
      <ellipse cx="14.5" cy="17" rx="1.3" ry="2" fill={INK} />
      <ellipse cx="22.5" cy="17" rx="1.3" ry="2" fill={INK} />

      {/* receipt */}
      <rect x="39" y="25" width="6" height="9" rx="1" fill={BODY} stroke={INK} strokeWidth="1.4" />
      <path d="M40.8 28.5h2.4M40.8 31h2.4" stroke={ACCENT} strokeWidth="1" />

      {/* register screen */}
      <path
        d="M24 31l3-11h13l-1.2 11H24Z"
        fill={SCREEN}
        stroke={INK}
        strokeWidth="1.6"
      />
      <path
        d="M33 22.2l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9.9-2.2Z"
        fill={SPARK}
      />

      {/* register base */}
      <rect x="19" y="31" width="23" height="9" rx="2.5" fill={REGISTER} stroke={INK} strokeWidth="1.6" />
      <path d="M24 35.5h5M32 35.5h5" stroke={SPARK} strokeWidth="1" opacity="0.6" />
    </svg>
  )
}

import { cn } from "@/lib/utils"

interface ParchmentScrollIconProps {
  className?: string
}

const INK = "#6E4A32"
const PAPER = "#F3DDAE"
const ROLL = "#E2BF84"
const CURL = "#E8C990"
const WRITING = "#A47148"
const STAIN = "#C99A62"
const SPIRAL = "#8A5A36"

/**
 * Standing parchment scroll with torn edges and curled rolls at the top and bottom,
 * matching the chat parchment bubbles. Fixed brand colors for Light and Dark Kiroween.
 */
export function ParchmentScrollIcon({ className }: ParchmentScrollIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      strokeLinejoin="round"
      strokeLinecap="round"
      className={cn("size-5", className)}
    >
      {/* sheet with torn left, right, and bottom edges */}
      <path
        d="M5.9 5 L5.2 6.5 L6.1 7.7 L5.3 9.3 L6.2 10.5 L5.2 12.1 L5.9 13.5 L5.1 15 L6 16.3 L5.4 17.9 L6 19.1 L9 19.5 L10.2 18.9 L12 19.6 L14.1 19 L15.6 19.5 L18.1 19.1 L18.8 17.7 L18 16.4 L18.8 14.9 L17.9 13.4 L18.9 11.9 L18.1 10.4 L18.8 8.9 L17.6 8.3 L18.3 7.5 L18.7 6.1 L18.1 4.9 Z"
        fill={PAPER}
        stroke={INK}
        strokeWidth={1.1}
      />
      {/* age marks */}
      <path d="M6.4 6.2 L7.6 6.4 M16.9 17.6 L17.8 17.3" stroke={STAIN} strokeWidth={0.9} />
      <circle cx="8" cy="16.8" r="0.7" fill={ROLL} />
      <circle cx="16.3" cy="7.2" r="0.5" fill={ROLL} />
      {/* writing */}
      <path d="M8.4 9.2h6.8M8.4 12h6.2M8.4 14.8h4.6" stroke={WRITING} strokeWidth={1.1} />
      {/* top roll, curled on the left */}
      <path
        d="M4.6 2.9 Q12 2.1 19.9 2.8 Q21 4.1 20 5.6 Q12.2 6.3 4.6 5.7 Z"
        fill={ROLL}
        stroke={INK}
        strokeWidth={1.1}
      />
      <circle cx="4.6" cy="4.3" r="1.9" fill={CURL} stroke={INK} strokeWidth={1.1} />
      <path d="M4.6 4.3 m-0.7 0 a0.7 0.7 0 1 1 0.7 0.7" stroke={SPIRAL} strokeWidth={0.9} />
      {/* bottom roll, curled on the right */}
      <path
        d="M4 18.4 Q12 17.7 19.4 18.3 L19.4 21.2 Q12 21.9 4 21.3 Q3 19.8 4 18.4 Z"
        fill={ROLL}
        stroke={INK}
        strokeWidth={1.1}
      />
      <circle cx="19.4" cy="19.75" r="1.9" fill={CURL} stroke={INK} strokeWidth={1.1} />
      <path d="M19.4 19.75 m0.7 0 a0.7 0.7 0 1 1 -0.7 -0.7" stroke={SPIRAL} strokeWidth={0.9} />
    </svg>
  )
}

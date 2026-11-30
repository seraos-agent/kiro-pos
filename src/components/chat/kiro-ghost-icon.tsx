import { cn } from "@/lib/utils"

interface KiroGhostIconProps {
  className?: string
}

/** Soft Kiro-style ghost glyph. Inherits the current text color. */
export function KiroGhostIcon({ className }: KiroGhostIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 3.2 18.8 C 5.2 16.4, 6.0 13.4, 6.4 10.2 C 6.9 6.0, 9.8 3.2, 13.4 3.2 C 17.5 3.2, 20.4 6.2, 20.4 10.6 C 20.4 14.4, 19.6 17.6, 17.8 19.8 C 16.5 21.1, 14.8 20.5, 13.6 19.5 C 12.2 20.7, 10.0 21.0, 8.2 20.0 C 6.2 20.5, 4.2 20.2, 3.2 18.8 Z M 12.2 8.35 A 1.25 2.05 0 1 0 12.2 12.45 A 1.25 2.05 0 1 0 12.2 8.35 Z M 16.2 8.35 A 1.25 2.05 0 1 0 16.2 12.45 A 1.25 2.05 0 1 0 16.2 8.35 Z"
      />
    </svg>
  )
}

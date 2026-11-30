import { cn } from "@/lib/utils"

interface BatIconProps {
  className?: string
}

/** Flying bat silhouette (lucide-react has no bat icon). Inherits the current text color. */
export function BatIcon({ className }: BatIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-5", className)}
    >
      <path d="M 12 8.8 L 13.1 8.5 L 13.9 6.2 L 14.5 9.1 C 17.2 6.8, 20.4 6.6, 23 7.6 C 21.4 9.7, 21.1 12.1, 21.6 14.3 Q 19.4 12.6, 17.5 14.5 Q 15.7 13.1, 14.0 15.0 Q 12.9 14.3, 12 17.2 Q 11.1 14.3, 10.0 15.0 Q 8.3 13.1, 6.5 14.5 Q 4.6 12.6, 2.4 14.3 C 2.9 12.1, 2.6 9.7, 1 7.6 C 3.6 6.6, 6.8 6.8, 9.5 9.1 L 10.1 6.2 L 10.9 8.5 Z" />
    </svg>
  )
}

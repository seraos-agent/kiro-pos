import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface SettingsPanelProps {
  title: string
  description?: string
  icon: LucideIcon
  /** Optional element on the right of the header, such as a status badge. */
  action?: ReactNode
  className?: string
  children?: ReactNode
}

/** Frosted panel with an icon header. Same look as the cards on the POS and Shift pages. */
export function SettingsPanel({
  title,
  description,
  icon: Icon,
  action,
  className,
  children,
}: SettingsPanelProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface/90 p-4 shadow-sm backdrop-blur-md sm:p-5",
        className
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
            <Icon size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold leading-tight text-foreground">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </section>
  )
}

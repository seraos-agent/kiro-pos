import Link from "next/link"
import { ArrowUpRight, Layers } from "lucide-react"
import { SettingsPanel } from "@/components/settings/settings-panel"
import { CAFE_MODULES, RETAIL_MODULES, SETTINGS_LABELS } from "@/lib/shift-labels.utils"

interface ModuleColumnProps {
  title: string
  modules: readonly string[]
  href: string
  linkLabel: string
}

function ModuleColumn({ title, modules, href, linkLabel }: ModuleColumnProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface-alt/60 p-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
        {modules.map((module) => (
          <li key={module} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
            <span className="min-w-0 break-words">{module}</span>
          </li>
        ))}
      </ul>
      <Link
        href={href}
        className="mt-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-4 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        {linkLabel}
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    </div>
  )
}

export function SkeletonCrewBlueprintCard() {
  return (
    <SettingsPanel
      title={SETTINGS_LABELS.blueprintTitle}
      description={SETTINGS_LABELS.blueprintDescription}
      icon={Layers}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ModuleColumn
          title={SETTINGS_LABELS.cafeModulesTitle}
          modules={CAFE_MODULES}
          href="/cafe"
          linkLabel={SETTINGS_LABELS.cafeAppLink}
        />
        <ModuleColumn
          title={SETTINGS_LABELS.retailModulesTitle}
          modules={RETAIL_MODULES}
          href="/retail"
          linkLabel={SETTINGS_LABELS.retailAppLink}
        />
      </div>
    </SettingsPanel>
  )
}
